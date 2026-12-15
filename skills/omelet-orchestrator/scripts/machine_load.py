"""One read-only host sample. Advise on new jobs, never launch or stop them."""

import argparse
import ctypes
import json
import os
from pathlib import Path
import shutil
import sys
import time

MIB = 1024**2


def cpu_times():
    """Return aggregate idle and total ticks in the same units."""
    if sys.platform == "win32":
        idle, kernel, user = (ctypes.c_uint64() for _ in range(3))
        if not ctypes.windll.kernel32.GetSystemTimes(
            ctypes.byref(idle), ctypes.byref(kernel), ctypes.byref(user)
        ):
            raise ctypes.WinError()
        # Windows includes idle ticks in kernel time.
        return idle.value, kernel.value + user.value
    if sys.platform == "linux":
        with open("/proc/stat", encoding="ascii") as f:
            fields = f.readline().split()
        # Exclude guest counters already included in user/nice. Treat I/O wait
        # as occupied capacity rather than inviting more work.
        ticks = [int(n) for n in fields[1:9]]
        if fields[:1] == ["cpu"] and len(ticks) >= 4:
            return ticks[3], sum(ticks)
    raise OSError("CPU counters unavailable")


def cpu_percent():
    idle, total = cpu_times()
    time.sleep(0.5)
    end_idle, end_total = cpu_times()
    elapsed = end_total - total
    if elapsed <= 0 or not 0 <= end_idle - idle <= elapsed:
        raise ValueError("inconsistent counters")
    return round(100 * (1 - (end_idle - idle) / elapsed), 1)


def memory_mib():
    if sys.platform == "win32":
        class MemoryStatus(ctypes.Structure):
            _fields_ = [
                ("length", ctypes.c_uint32), ("load", ctypes.c_uint32),
                ("total", ctypes.c_uint64), ("available", ctypes.c_uint64),
                ("remaining_fields", ctypes.c_uint64 * 5),
            ]

        status = MemoryStatus()
        status.length = ctypes.sizeof(status)
        if not ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(status)):
            raise ctypes.WinError()
        return status.available // MIB, status.total // MIB
    if sys.platform == "linux":
        with open("/proc/meminfo", encoding="ascii") as f:
            values = {}
            for line in f:
                key, _, value = line.partition(":")
                if key in ("MemAvailable", "MemTotal"):
                    values[key] = int(value.split()[0])
        return values["MemAvailable"] // 1024, values["MemTotal"] // 1024
    raise OSError("memory counters unavailable")


def sample(path):
    cpu = available = total = free = None
    try:
        cpu = cpu_percent()
    except (OSError, ValueError):
        pass
    try:
        available, total = memory_mib()
        if total <= 0 or not 0 <= available <= total:
            available = total = None
    except (OSError, KeyError, IndexError, ValueError):
        pass
    try:
        free = shutil.disk_usage(path.resolve(strict=True)).free // MIB
    except (OSError, RuntimeError):
        pass
    return dict(cpu_busy_pct=cpu, available_mib=available, total_mib=total,
                disk_free_mib=free, logical_cpus=os.cpu_count())


def advise(load, jobs, job_mib=None, disk_mib=None):
    """Conservative starting ceiling for independent, single-core jobs."""
    limits = {"requested": jobs}
    free = load["disk_free_mib"]
    if free is None and disk_mib:
        limits["unverified disk budget"] = 0
    elif free is not None and free < (disk_mib or 1):
        limits["disk"] = 0
    if None in load.values():
        limits["incomplete sample"] = 1
    cpu = load["cpu_busy_pct"]
    if cpu is not None and load["logical_cpus"]:
        idle = int(load["logical_cpus"] * (100 - cpu) / 100)
        limits["cpu"] = 1 if cpu >= 85 else max(1, idle)
    available, total = load["available_mib"], load["total_mib"]
    if available is None and job_mib:
        limits["unverified memory budget"] = 0
    elif available is not None and total:
        budget = max(0, available - total // 10)
        if job_mib:
            limits["memory"] = budget // job_mib
        elif not budget:
            limits["memory"] = 0
    if not job_mib:
        limits["unmeasured job"] = 1
    ceiling = min(limits.values())
    return {"max_new_jobs": ceiling,
            "limited_by": [k for k, v in limits.items() if v == ceiling]}


def positive(value):
    number = int(value)
    if number < 1:
        raise argparse.ArgumentTypeError("expected a positive integer")
    return number


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--path", type=Path, default=Path.cwd(), help="existing output directory")
    parser.add_argument("--jobs", type=positive, default=1, help="requested concurrent jobs")
    parser.add_argument("--job-mib", type=positive, help="peak RAM per job including children")
    parser.add_argument("--disk-mib", type=positive, help="total free space needed for this phase")
    args = parser.parse_args()
    load = sample(args.path)
    print(json.dumps({**load, **advise(load, args.jobs, args.job_mib, args.disk_mib)}))


if __name__ == "__main__":
    main()
