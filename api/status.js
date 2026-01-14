export default function handler(req, res) {
    const { id } = req.query;

    if (!id) {
        return res.status(400).json({ error: 'Job ID required' });
    }

    const job = global.jobResults?.[id];

    if (!job) {
        return res.status(404).json({ error: 'Job not found' });
    }

    res.json({
        jobId: id,
        status: job.status,
        ...job,
        timestamp: new Date(job.timestamp).toISOString()
    });
}