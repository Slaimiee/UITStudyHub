//! Local Agent settings are outside the portable vault, bound to this Windows
//! account, profile and vault path. Never fall back to a plaintext file.
use serde_json::Value;
use std::path::Path;

const ERROR: &str = "Không đọc hoặc lưu được cấu hình Agent đã bảo vệ trên máy này.";

#[cfg(not(windows))]
pub fn load(_: &Path, _: &Path) -> Result<Value, String> {
    Err(ERROR.into())
}
#[cfg(not(windows))]
pub fn save(_: &Path, _: &Path, _: &Value) -> Result<(), String> {
    Err(ERROR.into())
}

#[cfg(windows)]
pub use local::{load, save};

#[cfg(windows)]
mod local {
    use super::*;
    use sha2::{Digest, Sha256};
    use std::{
        fs,
        io::{ErrorKind, Read, Write},
        os::windows::ffi::OsStrExt,
        path::PathBuf,
        ptr::{null, null_mut},
    };
    use windows_sys::Win32::{
        Foundation::LocalFree,
        Security::Cryptography::{
            CryptProtectData, CryptUnprotectData, CRYPTPROTECT_UI_FORBIDDEN, CRYPT_INTEGER_BLOB,
        },
    };

    const LIMIT: usize = 2 * 1024 * 1024;

    fn location(home: &Path, root: &Path) -> Result<(PathBuf, [u8; 32]), String> {
        let mut binding = Sha256::new();
        binding.update(b"UITStudyHub/agent-settings/v1");
        crate::objects::safe(home).map_err(|_| ERROR)?;
        crate::objects::safe(root).map_err(|_| ERROR)?;
        let home = home.canonicalize().map_err(|_| ERROR)?;
        let root = root.canonicalize().map_err(|_| ERROR)?;
        if !home.is_dir() || !root.is_dir() || home.starts_with(&root) {
            return Err(ERROR.into());
        }
        for path in [&home, &root] {
            for unit in path.as_os_str().encode_wide() {
                binding.update(unit.to_le_bytes());
            }
            binding.update([0, 0]);
        }
        let entropy: [u8; 32] = binding.finalize().into();
        let path = home.join(format!("agent-{}.dpapi", crate::vault::hex(&entropy)));
        Ok((path, entropy))
    }

    fn wipe(bytes: &mut [u8]) {
        for byte in bytes {
            // SAFETY: each reference is unique and points to an initialized byte.
            unsafe { std::ptr::write_volatile(byte, 0) };
        }
    }

    fn dpapi(input: &mut [u8], entropy: &mut [u8; 32], protect: bool) -> Result<Vec<u8>, String> {
        if input.is_empty() || input.len() > LIMIT {
            return Err(ERROR.into());
        }
        let data = CRYPT_INTEGER_BLOB {
            cbData: input.len() as u32,
            pbData: input.as_mut_ptr(),
        };
        let extra = CRYPT_INTEGER_BLOB {
            cbData: 32,
            pbData: entropy.as_mut_ptr(),
        };
        let mut out = CRYPT_INTEGER_BLOB::default();
        // SAFETY: buffers live through each synchronous call. No machine-wide
        // flag, prompts, optional description or other output allocations.
        let ok = unsafe {
            if protect {
                CryptProtectData(
                    &data,
                    null(),
                    &extra,
                    null(),
                    null(),
                    CRYPTPROTECT_UI_FORBIDDEN,
                    &mut out,
                )
            } else {
                CryptUnprotectData(
                    &data,
                    null_mut(),
                    &extra,
                    null(),
                    null(),
                    CRYPTPROTECT_UI_FORBIDDEN,
                    &mut out,
                )
            }
        };
        if ok == 0 || out.pbData.is_null() {
            return Err(ERROR.into());
        }
        // SAFETY: on success DPAPI returns cbData bytes allocated by LocalAlloc.
        // Copy before wiping and freeing the returned buffer exactly once.
        let bytes = unsafe { std::slice::from_raw_parts_mut(out.pbData, out.cbData as usize) };
        let result = bytes.to_vec();
        wipe(bytes);
        unsafe { LocalFree(out.pbData.cast()) };
        Ok(result)
    }

    pub fn load(home: &Path, root: &Path) -> Result<Value, String> {
        let (path, mut entropy) = location(home, root)?;
        match fs::symlink_metadata(&path) {
            Err(e) if e.kind() == ErrorKind::NotFound => return Ok(Value::Null),
            Ok(m) if m.is_file() => crate::objects::safe(&path).map_err(|_| ERROR)?,
            _ => return Err(ERROR.into()),
        }
        let mut encrypted = Vec::new();
        fs::File::open(path)
            .map_err(|_| ERROR)?
            .take(LIMIT as u64 + 1)
            .read_to_end(&mut encrypted)
            .map_err(|_| ERROR)?;
        let mut clear = dpapi(&mut encrypted, &mut entropy, false)?;
        let parsed = serde_json::from_slice(&clear).map_err(|_| ERROR.to_string());
        wipe(&mut clear);
        parsed
    }

    pub fn save(home: &Path, root: &Path, value: &Value) -> Result<(), String> {
        let (path, mut entropy) = location(home, root)?;
        let mut clear = serde_json::to_vec(value).map_err(|_| ERROR)?;
        let protected = dpapi(&mut clear, &mut entropy, true);
        wipe(&mut clear);
        let encrypted = protected?;
        if encrypted.len() > LIMIT {
            return Err(ERROR.into());
        }
        // Same-volume atomic replacement. Only ciphertext reaches the staging file.
        let mut tmp =
            tempfile::NamedTempFile::new_in(path.parent().ok_or(ERROR)?).map_err(|_| ERROR)?;
        tmp.write_all(&encrypted).map_err(|_| ERROR)?;
        tmp.as_file().sync_all().map_err(|_| ERROR)?;
        tmp.persist(&path).map_err(|_| ERROR)?;
        Ok(())
    }

    #[cfg(test)]
    mod tests {
        use super::*;
        use serde_json::json;

        #[test]
        fn agent_store_restart_replace_and_no_plaintext() {
            let dir = tempfile::tempdir().unwrap();
            let home = dir.path();
            let root = home.join("Sổ tay");
            fs::create_dir(&root).unwrap();
            assert!(load(home, &root).unwrap().is_null());
            let secret = "synthetic-credential-for-testing-only";
            let value = json!({"token":secret,"active":true,"name":"Cơ sở dữ liệu"});
            save(home, &root, &value).unwrap();
            assert!(load(home, &root).unwrap() == value);
            let encrypted = fs::read(location(home, &root).unwrap().0).unwrap();
            assert!(!encrypted
                .windows(secret.len())
                .any(|w| w == secret.as_bytes()));
            assert_eq!(fs::read_dir(&root).unwrap().count(), 0);
            assert!(save(home, &root, &Value::String("x".repeat(LIMIT))).is_err());
            assert!(load(home, &root).unwrap() == value);
            save(home, &root, &json!({"disabled":true})).unwrap();
            assert_eq!(load(home, &root).unwrap(), json!({"disabled":true}));
            assert_eq!(fs::read_dir(home).unwrap().count(), 2);
        }

        #[test]
        fn agent_store_rejects_transplanted_and_damaged_settings() {
            let dir = tempfile::tempdir().unwrap();
            let home = dir.path();
            let root = home.join("One");
            let other = home.join("Two");
            let qa = home.join("QA");
            for path in [&root, &other, &qa] {
                fs::create_dir(path).unwrap();
            }
            save(home, &root, &json!({"value":"test"})).unwrap();
            let path = location(home, &root).unwrap().0;
            for (h, r) in [(home, &other), (qa.as_path(), &root)] {
                assert!(load(h, r).unwrap().is_null());
                fs::copy(&path, location(h, r).unwrap().0).unwrap();
                assert!(load(h, r).is_err());
            }
            let mut data = fs::read(&path).unwrap();
            let i = data.len() / 2;
            data[i] ^= 1;
            fs::write(&path, data).unwrap();
            assert!(load(home, &root).is_err());
            assert!(save(home, home, &json!({})).is_err());
        }
    }
}
