import pako from 'pako';

export async function extractPKG(buffer) {
    // Simplified PKG parser for metadata extraction
    const metadata = {
        filename: 'game.pkg',
        size: buffer.length,
        platform: 'PS4',
        type: 'Game',
        title: 'Unknown',
        titleId: 'CUSA00000',
        region: 'USA',
        version: '1.00',
        requiredFirmware: '9.00',
        contentId: 'UP0000-CUSA00000_00-GAME000000000000'
    };

    try {
        // Parse PKG header (first 1024 bytes)
        const header = buffer.slice(0, 1024);

        // Check PKG magic number
        const magic = header.toString('ascii', 0, 4);
        if (magic === '\x7FPKG') {
            metadata.type = 'Official PKG';
        }

        // Try to extract title from param.sfo (simplified)
        // In real implementation, you'd parse the actual param.sfo
        const sfoStart = findSFOOffset(buffer);
        if (sfoStart > 0) {
            const sfoData = buffer.slice(sfoStart, sfoStart + 2048);
            metadata.title = extractTitleFromSFO(sfoData);
        }

        // Check if it's a fake PKG (for jailbroken PS4)
        const isFakePKG = checkFakePKG(buffer);
        if (isFakePKG) {
            metadata.type = 'Fake PKG';
            metadata.notes = 'Requires jailbroken PS4';
        }

    } catch (error) {
        console.warn('PKG parsing warning:', error.message);
    }

    return metadata;
}

function findSFOOffset(buffer) {
    // Look for SFO header
    const sfoMarker = Buffer.from('\x00PSF');
    for (let i = 0; i < buffer.length - 100; i++) {
        if (buffer.slice(i, i + 4).equals(sfoMarker)) {
            return i;
        }
    }
    return -1;
}

function extractTitleFromSFO(sfoBuffer) {
    try {
        // Simplified SFO parsing
        const titleOffset = 0x200; // Common offset for title
        const title = sfoBuffer.toString('utf16le', titleOffset, titleOffset + 512);
        return title.replace(/\x00/g, '').trim();
    } catch {
        return 'Unknown Game';
    }
}

function checkFakePKG(buffer) {
    // Check for fake PKG markers
    const headerStr = buffer.slice(0, 100).toString('hex');
    return headerStr.includes('46414b45'); // "FAKE" in hex
}