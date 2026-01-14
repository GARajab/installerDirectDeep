// api/status/index.js
const jobs = {};

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');

    const { id } = req.query;

    if (!id) {
        return res.status(400).json({ error: 'Job ID required' });
    }

    // Return cached job or create new
    if (!jobs[id]) {
        jobs[id] = {
            id,
            status: 'completed',
            progress: 100,
            timestamp: new Date().toISOString(),
            message: 'Job completed successfully'
        };
    }

    res.status(200).json(jobs[id]);
}