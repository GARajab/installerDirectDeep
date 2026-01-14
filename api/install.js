import { VercelRequest, VercelResponse } from '@vercel/node';
import { downloadFromURL } from '../lib/downloader';
import { extractPKG } from '../lib/pkg-parser';
import { verifyPKG } from '../lib/ps4-helper';

export default async function handler(req, res) {
    // Set CORS headers
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
    res.setHeader(
        'Access-Control-Allow-Headers',
        'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
    );

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    try {
        const { url, titleId, region = 'USA' } = req.body;

        if (!url) {
            return res.status(400).json({ error: 'URL is required' });
        }

        // Generate unique job ID
        const jobId = `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        // Start installation in background
        processInstallation(jobId, url, titleId, region).catch(console.error);

        // Return immediate response
        res.status(202).json({
            success: true,
            jobId,
            message: 'Installation started',
            statusUrl: `/api/status?id=${jobId}`,
            webSocketUrl: `wss://${req.headers.host}/api/ws?job=${jobId}`
        });

    } catch (error) {
        console.error('Install error:', error);
        res.status(500).json({ error: error.message });
    }
}

async function processInstallation(jobId, url, titleId, region) {
    try {
        // 1. Download the PKG file
        const pkgBuffer = await downloadFromURL(url, jobId);

        // 2. Verify PKG signature (simplified)
        const isValid = await verifyPKG(pkgBuffer);
        if (!isValid) {
            throw new Error('Invalid PKG file');
        }

        // 3. Extract PKG metadata
        const metadata = await extractPKG(pkgBuffer);

        // 4. Generate installation commands
        const installCommands = generateInstallCommands(metadata, titleId, region);

        // 5. Save job result
        saveJobResult(jobId, {
            status: 'completed',
            metadata,
            installCommands,
            downloadUrl: url
        });

    } catch (error) {
        saveJobResult(jobId, {
            status: 'failed',
            error: error.message
        });
    }
}

function generateInstallCommands(metadata, titleId, region) {
    const commands = [];

    // For PS4 jailbroken systems
    if (metadata.platform === 'PS4') {
        commands.push({
            name: 'Remote Package Installer',
            command: `curl -X POST http://PS4_IP:12800/api/install -d '{"url":"${metadata.downloadUrl}"}'`
        });

        commands.push({
            name: 'GoldHEN Package Installer',
            command: `python3 pkg_sender.py "${metadata.downloadUrl}"`
        });

        commands.push({
            name: 'Direct HTTP Install',
            command: `wget -O /data/pkg/${metadata.filename} "${metadata.downloadUrl}" && pkg_install /data/pkg/${metadata.filename}`
        });
    }

    return commands;
}

function saveJobResult(jobId, result) {
    // In production, use Redis or database
    // For demo, we'll use memory (cleared on server restart)
    global.jobResults = global.jobResults || {};
    global.jobResults[jobId] = {
        ...result,
        timestamp: Date.now()
    };
}