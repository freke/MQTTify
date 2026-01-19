set shell := ["bash", "-c"]

# Run the tauri dev environment
dev:
	nixGL bun tauri dev

# Build the release version
build:
	bun tauri build

# Run type checks and linters
check:
	bun run check
	cd src-tauri && cargo check

# Install dependencies
deps:
	bun install
