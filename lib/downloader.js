import axios from 'axios';
import { createWriteStream } from 'fs';
import { pipeline } from 'stream/promises';
import { Readable } from 'stream';
import crypto from 'crypto';

export async function downloadFromURL(url, jobId, onProgress = null) {
    return new Promise(async (resolve, reject) => {
        try {
            const response = await axios({
                method: 'GET',
                url: url,
                responseType: 'stream',
                maxRedirects: 5,
                timeout: 300000, // 5 minutes
                headers: {
                    'User-Agent': 'Mozilla/5.0 (PlayStation 4) AppleWebKit/537.36'
                }
            });

            const contentLength = parseInt(response.headers['content-length'], 10);
            let downloaded = 0;
            const chunks = [];

            response.data.on('data', (chunk) => {
                downloaded += chunk.length;
                chunks.push(chunk);

                if (onProgress && contentLength) {
                    const percent = (downloaded / contentLength * 100).toFixed(2);
                    onProgress({
                        percent,
                        downloaded,
                        total: contentLength,
                        speed: chunk.length
                    });
                }
            });

            response.data.on('end', () => {
                const buffer = Buffer.concat(chunks);

                // Calculate hash
                const hash = crypto.createHash('sha256').update(buffer).digest('hex');

                resolve({
                    buffer,
                    size: buffer.length,
                    hash,
                    contentType: response.headers['content-type']
                });
            });

            response.data.on('error', reject);

        } catch (error) {
            reject(new Error(`Download failed: ${error.message}`));
        }
    });
}

export async function downloadToFile(url, filepath, onProgress = null) {
    const response = await axios({
        method: 'GET',
        url: url,
        responseType: 'stream'
    });

    const writer = createWriteStream(filepath);
    const totalLength = response.headers['content-length'];
    let downloadedLength = 0;

    response.data.on('data', (chunk) => {
        downloadedLength += chunk.length;

        if (onProgress && totalLength) {
            onProgress({
                percent: (downloadedLength / totalLength * 100).toFixed(2),
                downloaded: downloadedLength,
                total: totalLength
            });
        }
    });

    await pipeline(response.data, writer);

    return {
        path: filepath,
        size: downloadedLength,
        success: true
    };
}