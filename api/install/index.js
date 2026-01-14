// api/install/index.js
export default async function handler(req, res) {
    // Set CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
        const { url, titleId, region = 'USA' } = body;

        if (!url) {
            return res.status(400).json({ error: 'URL is required' });
        }

        // Validate URL
        try {
            new URL(url);
        } catch {
            return res.status(400).json({ error: 'Invalid URL' });
        }

        // Generate job ID
        const jobId = `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        // Start processing in background (simulated)
        const result = await processInstallation(jobId, url, titleId, region);

        res.status(200).json({
            success: true,
            jobId,
            result,
            installUrl: `/api/download?url=${encodeURIComponent(url)}&title=${encodeURIComponent(result.title || 'Game')}`,
            qrCode: `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(url)}`,
            commands: [
                {
                    name: 'Remote Package Installer',
                    command: `Open RPI on PS4 and enter: ${url}`
                },
                {
                    name: 'Direct Download',
                    command: `wget -O "/data/pkg/game.pkg" "${url}"`
                }
            ]
        });

    } catch (error) {
        console.error('Error:', error);
        res.status(500).json({
            error: error.message,
            success: false
        });
    }
}

async function processInstallation(jobId, url, titleId, region) {
    // Simulate processing
    const gameInfo = await extractGameInfoFromUrl(url);

    return {
        status: 'completed',
        jobId,
        url,
        title: gameInfo.title || 'Unknown Game',
        titleId: titleId || gameInfo.titleId || 'CUSA00000',
        region,
        size: gameInfo.size || 'Unknown',
        type: gameInfo.type || 'Game',
        timestamp: new Date().toISOString()
    };
}

async function extractGameInfoFromUrl(url) {
    // Extract filename from URL
    const filename = url.split('/').pop() || 'game.pkg';
    const title = filename
        .replace(/\.pkg$/i, '')
        .replace(/[_-]/g, ' ')
        .replace(/([A-Z])/g, ' $1')
        .trim();

    // Common PS4 title patterns
    const patterns = [
        /CUSA\d{5}/i,
        /PPSA\d{5}/i,
        /HP\d{4}/i,
        /UP\d{4}/i
    ];

    let foundTitleId = '';
    for (const pattern of patterns) {
        const match = url.match(pattern);
        if (match) {
            foundTitleId = match[0].toUpperCase();
            break;
        }
    }

    return {
        filename,
        title: title || 'PS4 Game',
        titleId: foundTitleId,
        type: filename.includes('UPDATE') ? 'Update' :
            filename.includes('DLC') ? 'DLC' : 'Game',
        platform: 'PS4'
    };
}