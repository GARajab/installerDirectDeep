// api/download/index.js
import fetch from 'node-fetch';

export default async function handler(req, res) {
    const { url, title = 'game' } = req.query;

    if (!url) {
        return res.status(400).json({ error: 'URL parameter required' });
    }

    try {
        // Fetch the file
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Failed to fetch: ${response.statusText}`);
        }

        // Get content type and filename
        const contentType = response.headers.get('content-type') || 'application/octet-stream';
        const contentDisposition = response.headers.get('content-disposition') || '';
        let filename = title + '.pkg';

        // Extract filename from Content-Disposition
        const filenameMatch = contentDisposition.match(/filename\*?=["']?([^"'\s;]+)["']?/i);
        if (filenameMatch) {
            filename = decodeURIComponent(filenameMatch[1]);
        }

        // Set headers for download
        res.setHeader('Content-Type', contentType);
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('Access-Control-Allow-Origin', '*');

        // Stream the response
        const data = await response.buffer();
        res.send(data);

    } catch (error) {
        console.error('Download error:', error);
        res.status(500).json({
            error: error.message,
            success: false
        });
    }
}