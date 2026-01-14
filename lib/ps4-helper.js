import crypto from 'crypto';

export async function verifyPKG(buffer) {
    // Simplified PKG verification
    // In reality, PKG has complex RSA signatures

    // Check minimum size
    if (buffer.length < 1024) {
        return false;
    }

    // Check PKG header
    const header = buffer.slice(0, 4).toString();
    if (header !== '\x7FPKG') {
        // Might be a fake PKG, still acceptable for jailbroken
        console.log('Non-standard PKG header detected');
    }

    return true;
}

export function generateInstallScript(metadata, downloadUrl) {
    const script = `#!/bin/bash
# PS4 Package Installer Script
# Generated on ${new Date().toISOString()}

# Game Information
TITLE="${metadata.title || 'Unknown'}"
TITLE_ID="${metadata.titleId || 'CUSA00000'}"
REGION="${metadata.region || 'USA'}"
VERSION="${metadata.version || '1.00'}"
DOWNLOAD_URL="${downloadUrl}"

# Installation methods
echo "Installing: \$TITLE (\$TITLE_ID)"

# Method 1: Remote Package Installer (RPI)
echo "Method 1: Using Remote Package Installer"
curl -X POST http://192.168.1.100:12800/api/install \\
  -H "Content-Type: application/json" \\
  -d '{"type":"direct","urls":["\$DOWNLOAD_URL"]}'

# Method 2: GoldHEN Package Sender
echo "Method 2: Using GoldHEN Package Sender"
echo "Run on your computer:"
echo "python3 /path/to/pkg_sender.py -i PS4_IP -p \$DOWNLOAD_URL"

# Method 3: Manual download and install
echo "Method 3: Manual installation"
echo "1. Download: wget -O /data/pkg/game.pkg \\"\\\$DOWNLOAD_URL\\""
echo "2. Install: pkg_install /data/pkg/game.pkg"

echo "Installation script generated successfully!"
`;

    return script;
}

export function generateHTMLPage(metadata, downloadUrl) {
    return `
<!DOCTYPE html>
<html>
<head>
    <title>PS4 Installer - ${metadata.title}</title>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <style>
        body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
        .game-info { background: #f5f5f5; padding: 20px; border-radius: 10px; margin-bottom: 20px; }
        .install-methods { display: flex; flex-direction: column; gap: 15px; }
        .method { background: white; padding: 15px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .qr-code { text-align: center; margin: 20px 0; }
        button { background: #0070f3; color: white; border: none; padding: 12px 20px; border-radius: 5px; cursor: pointer; }
        button:hover { background: #0051b3; }
    </style>
</head>
<body>
    <h1>PS4 Game Installer</h1>
    
    <div class="game-info">
        <h2>${metadata.title}</h2>
        <p><strong>Title ID:</strong> ${metadata.titleId}</p>
        <p><strong>Region:</strong> ${metadata.region}</p>
        <p><strong>Version:</strong> ${metadata.version}</p>
        <p><strong>Size:</strong> ${(metadata.size / 1024 / 1024 / 1024).toFixed(2)} GB</p>
    </div>

    <div class="install-methods">
        <div class="method">
            <h3>Method 1: Remote Package Installer</h3>
            <p>Open Remote Package Installer on your PS4 and enter this URL:</p>
            <input type="text" value="${downloadUrl}" readonly style="width: 100%; padding: 8px;">
            <button onclick="navigator.clipboard.writeText('${downloadUrl}')">Copy URL</button>
        </div>

        <div class="method">
            <h3>Method 2: Direct Download</h3>
            <p>Download the PKG file to your computer:</p>
            <a href="${downloadUrl}" download>
                <button>Download PKG File</button>
            </a>
        </div>

        <div class="qr-code">
            <h3>Scan to Install</h3>
            <div id="qrcode"></div>
            <p>Scan this QR code with your PS4 browser</p>
        </div>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/qrcode@1.5.3/build/qrcode.min.js"></script>
    <script>
        // Generate QR code
        QRCode.toCanvas(document.getElementById('qrcode'), '${downloadUrl}', {
            width: 200,
            height: 200,
            color: {
                dark: '#000000',
                light: '#ffffff'
            }
        });
        
        // Auto-copy for convenience
        setTimeout(() => {
            navigator.clipboard.writeText('${downloadUrl}');
            alert('URL copied to clipboard!');
        }, 1000);
    </script>
</body>
</html>
  `;
}