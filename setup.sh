#!/bin/bash

# Poshmark Share Bot Setup Script
# Run this to install all dependencies

set -e

echo "🚀 Setting up Poshmark Share Bot..."
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js not found. Please install Node.js 18+ first:"
    echo "   https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js found: $(node --version)"

# Check if Rust is installed
if ! command -v cargo &> /dev/null; then
    echo "❌ Rust/Cargo not found. Installing Rust..."
    curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y
    source "$HOME/.cargo/env"
else
    echo "✅ Rust found: $(cargo --version)"
fi

echo ""
echo "📦 Installing root dependencies..."
npm install

echo ""
echo "📦 Installing automation engine dependencies..."
cd automation
npm install

echo ""
echo "🌐 Installing Playwright browsers..."
npx playwright install chrome

cd ..

echo ""
echo "✅ Setup complete!"
echo ""
echo "🎯 Next steps:"
echo "   1. Run the app:   npm run tauri:dev"
echo "   2. Configure your Poshmark credentials in Settings"
echo "   3. Click 'Start Automation'"
echo ""
echo "📚 Read README.md for full documentation"
echo ""
echo "⚠️  Remember: This is for educational purposes only!"
echo "    Use on a test account, not your primary Poshmark account."
echo ""
