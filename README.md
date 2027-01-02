# GALA VI

> **Experimental shader cache branch.** The Windows download below remains v1.0.1. This branch records up to 192 previously slow graphics pipelines in a local cache and prioritizes them during selective replay. It preserves the existing memory checks.
>
> In a five-minute foreground test with 4× frame generation and the compact overlay, we measured 51 gaps of at least 100 ms versus 25 on the previous build. Background load differed and both runs failed the final in-game clock check. These measurements are preliminary. The experiment remains outside the stable release.
>
> For development, enable selective replay with `LARP_LAZY_PIPELINES=1`, `LARP_LAZY_DRAWN_REPLAY=1` and `LARP_PRELOAD_NO_DEPTH=drawn`. The final trial also used `LARP_IN_WORLD_PIPELINE_WORKERS=3`.

A Windows x64 launcher and rendering engine with a sunset-themed interface, shader preparation, game settings and an in-game performance display.

**[Download the latest Windows release](https://github.com/gaylanamin/GALA-VI/releases/latest)**

![GALA VI launcher with Play and Prepare shaders controls](docs/gala-vi.png)

## Getting started

1. Download **GALA-VI-v1.0.1-win64.zip** under **Assets**. Extract the entire ZIP to a new, empty writable folder.
2. Open **GALA VI.exe**. Keep **GALA VI Engine.exe**, the DLLs, licenses, scripts and shader-replace folder together.
3. Select your own compatible game files. If the launcher asks for the engine, select **GALA VI Engine.exe** from the same folder.
4. Use the launcher’s setup controls to install the required graphics runtimes from their publishers. Internet access is needed for missing components. Install [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) if the launcher window does not open.
5. Choose your settings. Click **Prepare shaders**, allow it to finish, then click **Play**. F9 controls the performance display and F10 opens settings.

The package includes no game, game assets from an installation, saves, personal settings or precompiled user cache. Use only files you are authorized to use. This build includes the standard engine. The experimental standalone native renderer is omitted. GALA VI now keeps a separate launcher profile and prefers its bundled engine. Existing GALA VI preferences may carry over, including save and cache locations. Back up your settings before switching builds.

## What changed in V1

- GALA VI branding, a direct shader preparation button and updated in-game menus.
- Recent gameplay pipeline prioritization, incremental shader discovery and cache diagnostics.
- Offline cache validation and per-entry rebuilding on access. Memory pressure can still cause stutters.
- Manual releases through GitHub. The upstream updater is disabled.

This is an unsigned community build. Frame generation depends on GPU support. Displayed FPS includes generated frames and can exceed the rate at which the game renders.

## Source and credits

GALA VI is an independent modification of [Vodka Continued](https://git.gtahub.st/ClemEsBot1/vodka-continued) at commit `0209b943fd2b52faa66b208bb5c160a4d9d41fc4`, based on VODKA by skuza and contributors. It is unaffiliated with the upstream maintainers, Rockstar Games or Take-Two Interactive. All original copyright and license notices apply. See [LICENSE](LICENSE), [build notes](GALA-BUILD.md) and [upstream documentation](UPSTREAM.md).

The GALA VI release version and the underlying engine version (1.1.4) are tracked separately.
