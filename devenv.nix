{ pkgs, lib, config, inputs, ... }:
let
in
{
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
}
