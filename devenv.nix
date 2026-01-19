{ pkgs, lib, config, inputs, ... }:

let
    project_name = "MQTTify";
in
{
    env.PROJECT_NAME = project_name;

    languages.rust = {
        enable = true;
        # Uncomment for channel selection, need to add input
        #channel = "stable";
    };

    # Enable js with bun
    languages.javascript = {
        enable = true;
        bun.enable = true;
        bun.install.enable = true;
    };

    # Enable ts
    languages.typescript.enable = true;

    overlays = [
        inputs.nixgl.overlays.default
    ];

    packages = [
        pkgs.webkitgtk_4_1
        # Fixes issue with edm displays
        pkgs.nixgl.auto.nixGLDefault
        pkgs.just
        pkgs.jujutsu
    ];

    git-hooks.hooks = {
        rustfmt.enable = true;
        clippy.enable = true;
    };

    enterShell = ''
        bun --version
    '';

    scripts.run.exec = ''
        nixGL bun run tauri dev
    '';
    scripts.tauri-install = {
        exec = ''
            bun install
        '';
        description = "Install tauri packages";
    };
    scripts.tauri-run = {
        exec = ''
            nixGL bun run tauri dev
        '';
        description = "Run tauri package";
    };

    processes = {
        tauri = {
            exec = "tauri-run";
        };
    };
}
