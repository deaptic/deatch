pub const CLOUD_URL: &str = "https://deatch.deaptic.workers.dev";

pub fn os_version() -> String {
    sysinfo::System::long_os_version().unwrap_or_else(|_| "Windows".into())
}
