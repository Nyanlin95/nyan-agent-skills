$ErrorActionPreference = 'Stop'
try {
    Add-Type -TypeDefinition @'
using System;
using System.ComponentModel;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Threading.Tasks;

public static class AutoresearchJob {
    [StructLayout(LayoutKind.Sequential)]
    private struct StartInfo {
        public uint Size;
        public IntPtr Reserved, Desktop, Title;
        public uint X, Y, XSize, YSize, XChars, YChars, Fill, Flags;
        public ushort Show, ReservedBytes;
        public IntPtr ReservedData, Input, Output, Error;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct ProcessInfo {
        public IntPtr Process, Thread;
        public uint ProcessId, ThreadId;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct BasicLimits {
        public long ProcessTime, JobTime;
        public uint Flags;
        public UIntPtr MinimumWorkingSet, MaximumWorkingSet;
        public uint ActiveProcessLimit;
        public UIntPtr Affinity;
        public uint Priority, Scheduling;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct ExtendedLimits {
        public BasicLimits Basic;
        public ulong ReadOps, WriteOps, OtherOps, ReadBytes, WriteBytes, OtherBytes;
        public UIntPtr ProcessMemory, JobMemory, PeakProcessMemory, PeakJobMemory;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct Accounting {
        public long UserTime, KernelTime, PeriodUserTime, PeriodKernelTime;
        public uint PageFaults, TotalProcesses, ActiveProcesses, TerminatedProcesses;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct Security {
        public uint Size;
        public IntPtr Descriptor;
        public int InheritHandle;
    }

    [DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
    private static extern IntPtr CreateJobObject(IntPtr attributes, string name);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool SetInformationJobObject(IntPtr job, int kind, ref ExtendedLimits limits, uint size);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool QueryInformationJobObject(IntPtr job, int kind, out Accounting data, uint size, IntPtr returned);

    [DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
    private static extern IntPtr CreateFile(string name, uint access, uint share, ref Security security,
        uint disposition, uint flags, IntPtr template);

    [DllImport("kernel32.dll")]
    private static extern IntPtr GetStdHandle(int descriptor);

    [DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
    private static extern bool CreateProcess(string application, StringBuilder command, IntPtr processAttributes,
        IntPtr threadAttributes, bool inherit, uint flags, IntPtr environment, IntPtr cwd,
        ref StartInfo startup, out ProcessInfo child);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool AssignProcessToJobObject(IntPtr job, IntPtr process);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern uint ResumeThread(IntPtr thread);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern uint WaitForSingleObject(IntPtr handle, uint milliseconds);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool GetExitCodeProcess(IntPtr process, out uint code);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool TerminateJobObject(IntPtr job, uint exitCode);

    [DllImport("kernel32.dll")]
    private static extern bool TerminateProcess(IntPtr process, uint exitCode);

    [DllImport("kernel32.dll")]
    private static extern bool CloseHandle(IntPtr handle);

    private static void Check(bool success, string operation) {
        if (!success) throw new Win32Exception(Marshal.GetLastWin32Error(), operation + " failed");
    }

    public static int Run(string bash, string script) {
        var job = CreateJobObject(IntPtr.Zero, null);
        Check(job != IntPtr.Zero, "CreateJobObject");
        var nul = new IntPtr(-1);
        var child = new ProcessInfo();
        var assigned = false;
        try {
            var limits = new ExtendedLimits();
            limits.Basic.Flags = 0x2000; // JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
            Check(SetInformationJobObject(job, 9, ref limits, (uint)Marshal.SizeOf(limits)), "SetInformationJobObject");
            var security = new Security { Size = (uint)Marshal.SizeOf(typeof(Security)), InheritHandle = 1 };
            nul = CreateFile("NUL", 0x80000000, 3, ref security, 3, 0, IntPtr.Zero);
            Check(nul != new IntPtr(-1), "Open NUL");
            var info = new StartInfo { Size = (uint)Marshal.SizeOf(typeof(StartInfo)), Flags = 0x100,
                Input = nul, Output = GetStdHandle(-11), Error = GetStdHandle(-12) };
            var command = new StringBuilder("\"" + bash + "\" --noprofile --norc \"" + script + "\"");
            // Start suspended so Bash cannot create descendants before assignment.
            Check(CreateProcess(bash, command, IntPtr.Zero, IntPtr.Zero, true, 0x08000004, IntPtr.Zero, IntPtr.Zero,
                ref info, out child), "CreateProcess");
            Check(AssignProcessToJobObject(job, child.Process), "AssignProcessToJobObject");
            assigned = true;
            var cancel = Task.Factory.StartNew(() => Console.In.ReadLine(), TaskCreationOptions.LongRunning);
            Console.Error.WriteLine("T3_AUTORESEARCH_JOB_READY " + DateTimeOffset.UtcNow.ToUnixTimeMilliseconds());
            Console.Error.Flush();
            uint exit = 125;
            if (!cancel.IsCompleted) {
                Check(ResumeThread(child.Thread) != 0xffffffff, "ResumeThread");
                while (!cancel.IsCompleted) {
                    uint state = WaitForSingleObject(child.Process, 20);
                    if (state == 0) {
                        Check(GetExitCodeProcess(child.Process, out exit), "GetExitCodeProcess");
                        break;
                    }
                    Check(state == 258, "WaitForSingleObject");
                }
            }
            Check(TerminateJobObject(job, 125), "TerminateJobObject");
            var drain = Stopwatch.StartNew();
            while (true) {
                Accounting data;
                Check(QueryInformationJobObject(job, 1, out data, (uint)Marshal.SizeOf(typeof(Accounting)),
                    IntPtr.Zero), "QueryInformationJobObject");
                if (data.ActiveProcesses == 0) return (int)exit;
                if (drain.ElapsedMilliseconds >= 3000) throw new InvalidOperationException("Windows job did not drain");
                Thread.Sleep(10);
            }
        } finally {
            if (child.Process != IntPtr.Zero && !assigned) TerminateProcess(child.Process, 125);
            if (child.Process != IntPtr.Zero) CloseHandle(child.Process);
            if (child.Thread != IntPtr.Zero) CloseHandle(child.Thread);
            if (nul != new IntPtr(-1)) CloseHandle(nul);
            CloseHandle(job);
        }
    }
}
'@
    exit [AutoresearchJob]::Run($env:AUTORESEARCH_JOB_BASH, $env:AUTORESEARCH_JOB_SCRIPT)
} catch {
    [Console]::Error.WriteLine('T3_AUTORESEARCH_JOB_ERROR ' + ($_.Exception.Message -replace '[\r\n]+', ' '))
    exit 125
}
