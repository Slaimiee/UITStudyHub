// Windows .NET Framework 4.8. The packager injects only the public verification key.
using System;
using System.IO;
using System.Diagnostics;
using System.Security.Cryptography;
using System.Windows.Forms;
using System.Reflection;
using System.Threading;

internal static class Release25 {
    const string Key = "__KEY__";
    const string Product = "UITStudyHub";
    const string Delivery = "UITStudyHub.uitupdate";
    const string Launcher = "UITStudyHub-Setup.exe";
    static readonly string Here = AppDomain.CurrentDomain.BaseDirectory;
#if FIXTURE
    static readonly string Root = Path.GetFileName(Here.TrimEnd(Path.DirectorySeparatorChar)) == "installed" ? Here.TrimEnd(Path.DirectorySeparatorChar) : Path.Combine(Here, "installed");
    static readonly string Desktop = Path.Combine(Here, "Desktop");
#else
    static readonly string Root = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "UITStudyHub-Release");
    static readonly string Desktop = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
#endif
    static readonly string State = Path.Combine(Root, "versions.txt");
    static readonly string Installed = Path.Combine(Root, Launcher);
    static readonly string Channel = Path.Combine(Root, "Updates");
    static readonly string Shortcut = Path.Combine(Desktop, "UITStudyHub - Release.lnk");
    static readonly Version None = new Version(0,0,0);

    static void NoLink(string path) {
        if ((File.GetAttributes(path) & FileAttributes.ReparsePoint) != 0)
            throw new IOException("Unexpected link: " + path);
    }
    static void Ensure(string path) {
        Directory.CreateDirectory(path);
        NoLink(path);
    }
    static void Atomic(string path, byte[] bytes) {
        var tmp = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
        try {
            using (var stream = new FileStream(tmp, FileMode.CreateNew, FileAccess.Write, FileShare.None)) {
                stream.Write(bytes,0,bytes.Length);
                stream.Flush(true);
            }
            if (File.Exists(path)) {
                NoLink(path);
                File.Replace(tmp, path, null);
            } else File.Move(tmp,path);
        } finally { if (File.Exists(tmp)) File.Delete(tmp); }
    }
    static Version Parse(string value) {
        Version v;
        if (!Version.TryParse(value, out v) || v.Build < 0 || v.Revision >= 0 || v.ToString() != value)
            throw new InvalidDataException("Expected major.minor.patch");
        return v;
    }
    static Version[] Versions() {
        if (!File.Exists(State)) return new []{None,None,None};
        NoLink(State);
        string[] rows = File.ReadAllLines(State);
        if (rows.Length != 3) throw new InvalidDataException("Invalid version file");
        var result = Array.ConvertAll(rows, Parse);
        if (result[0] == None || result[2] < result[0] || result[2] < result[1])
            throw new InvalidDataException("Invalid active version");
        return result;
    }
    static void Switch(Version active, Version previous, Version highest) {
        Atomic(State, System.Text.Encoding.ASCII.GetBytes(active + "\n" + previous + "\n" + highest));
    }
    static byte[] Verify(string path) {
        NoLink(path);
        using (var file = File.OpenRead(path)) {
            if (file.Length < 4096 || file.Length > 268435456)
                throw new InvalidDataException("Bad package size");
            using (var source = new BinaryReader(file))
            using (var rsa = new RSACryptoServiceProvider(new CspParameters(24) { Flags = CspProviderFlags.CreateEphemeralKey })) {
                rsa.FromXmlString(Key);
                byte[] signature = source.ReadBytes(rsa.KeySize/8);
                byte[] binary = source.ReadBytes((int)(file.Length-file.Position));
                if (!rsa.VerifyData(binary, "SHA256", signature)) throw new InvalidDataException("Bad package signature");
                return binary;
            }
        }
    }
    static Version Inspect(string path) {
        var info = FileVersionInfo.GetVersionInfo(path);
        if (info.ProductName != Product) throw new InvalidDataException("Unexpected product");
        return Parse(info.ProductVersion);
    }
    static string Folder(Version v) { return Path.Combine(Root, "v" + v); }
    static string RunPath(Version v) { return Path.Combine(Folder(v), Product + ".exe"); }
    static void Check(Version v) {
        NoLink(Folder(v));
        byte[] image = Verify(Path.Combine(Folder(v), Delivery));
        string exe = RunPath(v);
        if (File.Exists(exe)) NoLink(exe);
        using (var sha = SHA256.Create()) {
            if (!File.Exists(exe) || !System.Linq.Enumerable.SequenceEqual(sha.ComputeHash(File.ReadAllBytes(exe)),sha.ComputeHash(image)))
                Atomic(exe,image);
        }
        if (Inspect(exe) != v) throw new InvalidDataException("Unexpected version");
    }
    static void Apply(string source, Version[] old, bool manual) {
        byte[] image = Verify(source);
        string stage = Path.Combine(Root,Guid.NewGuid().ToString("N"));
        Ensure(stage);
        try {
            string exe = Path.Combine(stage,Product + ".exe");
            Atomic(exe,image);
            Version v = Inspect(exe);
            if (v <= old[2]) {
                if (manual && v != old[0]) throw new InvalidDataException("Older release blocked");
                return;
            }
            string bundle = Path.Combine(stage,Delivery);
            File.Copy(source,bundle);
            if (!System.Linq.Enumerable.SequenceEqual(Verify(bundle),image)) throw new IOException("Package changed");
            if (!Directory.Exists(Folder(v))) Directory.Move(stage,Folder(v));
            Check(v);
            Switch(v,old[0],v);
        } finally {
            if (Directory.Exists(stage)) {
                File.Delete(Path.Combine(stage,Product + ".exe"));
                File.Delete(Path.Combine(stage,Delivery));
                Directory.Delete(stage);
            }
        }
    }
    static void Link() {
        Type type = Type.GetTypeFromProgID("WScript.Shell");
        dynamic shell = Activator.CreateInstance(type);
        dynamic link = shell.CreateShortcut(Shortcut);
        if (File.Exists(Shortcut) && !string.Equals(link.TargetPath,Installed,StringComparison.OrdinalIgnoreCase))
            throw new IOException("Existing shortcut is unrelated");
        link.TargetPath = Installed;
        link.WorkingDirectory = Root;
        link.Arguments = "";
        link.IconLocation = RunPath(Versions()[0]) + ",0";
        link.Save();
        dynamic undo = shell.CreateShortcut(Path.Combine(Root, "Rollback.lnk"));
        undo.TargetPath = Installed;
        undo.Arguments = "--rollback";
        undo.WorkingDirectory = Root;
        undo.Save();
    }
    static void DoWork(string action) {
        Ensure(Root);
        Ensure(Channel);
        var old = Versions();
        if (action == "--install") {
            if (File.Exists(Installed)) {
                NoLink(Installed);
                if (!System.Linq.Enumerable.SequenceEqual(File.ReadAllBytes(Installed),File.ReadAllBytes(Assembly.GetExecutingAssembly().Location)))
                    throw new IOException("Launcher mismatch. Use the signed update channel.");
            }
            Apply(Path.Combine(Here,Delivery),old,true);
            if (!File.Exists(Installed)) Atomic(Installed,File.ReadAllBytes(Assembly.GetExecutingAssembly().Location));
            Check(Versions()[0]);
            Link();
            return;
        }
        if (old[0] == None) throw new IOException("Install UITStudyHub first");
        if (action == "--rollback") {
            if (old[1] == None) throw new IOException("No previous release");
            Check(old[1]);
            Switch(old[1],old[0],old[2]);
            return;
        }
        string next = Path.Combine(Channel,Delivery);
        if (File.Exists(next)) {
            try { Apply(next,old,false); }
            catch (Exception e) {
                Atomic(Path.Combine(Root,"update-error.txt"), System.Text.Encoding.UTF8.GetBytes(e.Message));
#if FIXTURE
                throw;
#endif
            }
        }
        var current = Versions();
        try { Check(current[0]); }
        catch {
            if (current[1] == None) throw;
            Check(current[1]);
            Switch(current[1],current[0],current[2]);
        }
#if !FIXTURE
        string app = RunPath(Versions()[0]);
        Process.Start(new ProcessStartInfo(app) { WorkingDirectory = Path.GetDirectoryName(app), UseShellExecute = false });
#endif
    }
    [STAThread]
    static int Main(string[] args) {
        string action = args.Length == 0 ? (string.Equals(Installed, Assembly.GetExecutingAssembly().Location,StringComparison.OrdinalIgnoreCase) ? "--run" : "--install") : args[0];
        try {
            if (action != "--install" && action != "--run" && action != "--rollback") throw new ArgumentException("Invalid action");
            using (var mutex = new Mutex(false, "Local\\UITStudyHub-Release-25")) {
                try { if (!mutex.WaitOne(0)) throw new IOException("Update in progress"); }
                catch (AbandonedMutexException) { }
                try { DoWork(action); } finally { mutex.ReleaseMutex(); }
            }
#if !FIXTURE
            if (action != "--run") MessageBox.Show("UITStudyHub " + Versions()[0] + " đã sẵn sàng.\nMở UITStudyHub - Release trên màn hình chính.\n\nThư mục cập nhật và quay lui:\n" + Root,Product);
#endif
            return 0;
        } catch (Exception e) {
#if FIXTURE
            Console.Error.WriteLine(e.Message);
#else
            MessageBox.Show("Không thể hoàn tất thao tác.\n" + e.Message,Product,MessageBoxButtons.OK,MessageBoxIcon.Error);
#endif
            return 1;
        }
    }
}
