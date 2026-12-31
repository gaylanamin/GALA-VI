# Building GALA VI V1

The public tree contains the modified source for the Windows launcher and engine. It preserves upstream source headers and build names. The Windows package uses GALA VI.exe and GALA VI Engine.exe. No retail game files are required to compile this tree.

## Windows x64

Use the Rust GNU toolchain in rust-toolchain.toml with the x86_64-pc-windows-gnu host, MinGW-w64 with windres, Node.js, pnpm and Microsoft's DirectX Shader Compiler (DXC). Set DXC to the executable path. Keep the checkout and Cargo target paths free of spaces for windres.

1. Run scripts/fetch-ffx.ps1 for the optional FidelityFX shader build inputs.
2. In the project root, run `cargo build --locked --release -p larp`. Copy target/release/vodka.exe as GALA VI Engine.exe. Keep the generated shader-replace folder from the release build beside it.
3. In launcher, run `pnpm install --frozen-lockfile` and `pnpm run build`. In launcher/src-tauri run `cargo build --locked --release`. Copy target/release/larp-launcher.exe as GALA VI.exe.
4. Include the matching x64 WebView2Loader.dll from Microsoft.Web.WebView2, SDL3, the toolchain runtime DLLs and their notices. Include LICENSE, the licenses directory and scripts/get-runtimes.ps1. Additional graphics runtimes are installed at setup.
5. Use Rust's --remap-path-prefix for your checkout, Cargo and user directories when redistributing. Check both programs for machine paths before packaging.

## Changes in this fork

The launcher and overlay have new branding, controls and diagnostics. The engine uses prior gameplay to prioritize pending pipelines, releases startup lookup data earlier and indexes empty shader discovery windows. Cached output validation stays active. The Windows launcher looks for GALA VI Engine.exe first and keeps legacy path support.

The upstream maintainer workflows and funding configuration are excluded. Historical upstream documentation and scripts can refer to different executable names or build targets. The release ZIP contains the Windows binaries rather than a copy of a local installation.
