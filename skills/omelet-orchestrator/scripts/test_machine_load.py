import io
import json
from pathlib import Path
import subprocess
import sys
import unittest
from unittest.mock import patch

import machine_load as probe


class MachineLoadTests(unittest.TestCase):
    def setUp(self):
        self.load = dict(cpu_busy_pct=25, logical_cpus=8, available_mib=7500,
                         total_mib=10000, disk_free_mib=5000)

    def test_tightest_limit_and_recovery(self):
        def jobs(**values):
            return probe.advise({**self.load, **values}, 8, 1000, 5000)["max_new_jobs"]

        self.assertEqual(jobs(), 6)
        self.assertEqual(jobs(cpu_busy_pct=62.5), 3)
        self.assertEqual(jobs(cpu_busy_pct=90, logical_cpus=64), 1)
        self.assertEqual(jobs(available_mib=3500), 2)
        self.assertEqual(jobs(available_mib=1999), 0)
        self.assertEqual(jobs(disk_free_mib=4999), 0)
        self.assertEqual(jobs(disk_free_mib=None), 0)
        self.assertEqual(jobs(available_mib=None, total_mib=None), 0)
        self.assertEqual(jobs(cpu_busy_pct=None), 1)
        self.assertEqual(jobs(), 6)
        self.assertEqual(probe.advise(self.load, 2, 1000)["max_new_jobs"], 2)
        self.assertEqual(probe.advise(self.load, 8)["max_new_jobs"], 1)

    def test_pressure_beats_an_unmeasured_pilot(self):
        for field, value in (("available_mib", 1000), ("disk_free_mib", 0)):
            with self.subTest(field=field):
                self.assertEqual(probe.advise({**self.load, field: value}, 6)["max_new_jobs"], 0)
        busy = probe.advise({**self.load, "cpu_busy_pct": 85, "logical_cpus": 64}, 6, 1000)
        self.assertEqual(busy, {"max_new_jobs": 1, "limited_by": ["cpu"]})

    @patch.object(probe, "cpu_percent", return_value=10)
    @patch.object(probe, "memory_mib", return_value=(7500, 10000))
    def test_missing_output_path_cannot_borrow_space_from_cwd(self, _memory, _cpu):
        load = probe.sample(Path(__file__) / "missing")
        self.assertIsNone(load["disk_free_mib"])
        self.assertEqual(probe.advise(load, 6, 1000)["max_new_jobs"], 1)
        self.assertEqual(probe.advise(load, 6, 1000, 1),
                         {"max_new_jobs": 0, "limited_by": ["unverified disk budget"]})

    @patch.object(probe.time, "sleep")
    @patch.object(probe.sys, "platform", "linux")
    def test_linux_counts_deltas_and_available_memory(self, sleep):
        samples = [
            io.StringIO("cpu 100 0 20 80 0 0 0 0 10 0\n"),
            io.StringIO("cpu 110 0 20 155 15 0 0 0 20 0\n"),
            io.StringIO("MemTotal: 8192 kB\nMemFree: 32 kB\nMemAvailable: 4096 kB\n"),
        ]
        with patch("builtins.open", side_effect=samples):
            self.assertEqual(probe.cpu_percent(), 25)
            self.assertEqual(probe.memory_mib(), (4, 8))
        sleep.assert_called_once()

    @patch.object(probe.time, "sleep")
    def test_bad_counters_do_not_invent_capacity_or_hide_disk(self, _sleep):
        with patch.object(probe, "cpu_times", side_effect=[(4, 10), (4, 10)]), \
                patch.object(probe, "memory_mib", side_effect=PermissionError):
            load = probe.sample(Path.cwd())
        self.assertIsNone(load["cpu_busy_pct"])
        self.assertIsNone(load["available_mib"])
        self.assertIsNotNone(load["disk_free_mib"])

    def test_cli_reports_only_aggregate_fields_and_rejects_invalid_budgets(self):
        command = [sys.executable, probe.__file__]
        result = subprocess.run(command, capture_output=True, text=True, check=True)
        load = json.loads(result.stdout)
        self.assertEqual(set(load), set(self.load) | {"limited_by", "max_new_jobs"})
        self.assertIsNotNone(load["disk_free_mib"])
        for flag, value in (("--jobs", "0"), ("--job-mib", "-1"), ("--disk-mib", "unknown")):
            with self.subTest(flag=flag):
                invalid = subprocess.run([*command, flag, value], capture_output=True, text=True)
                self.assertEqual(invalid.returncode, 2)
                self.assertEqual(invalid.stdout, "")
