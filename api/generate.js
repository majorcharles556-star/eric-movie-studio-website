const DEFAULT_MODEL = "fal-ai/wan/v2.1/image-to-video";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!process.env.FAL_KEY) {
    return res.status(500).json({ error: "Missing FAL_KEY on server" });
  }

  try {
    const { prompt, imageUrl, aspectRatio, requestId, model } = req.body || {};
    const endpoint = model || DEFAULT_MODEL;
    const headers = {
      Authorization: `Key ${process.env.FAL_KEY}`,
      "Content-Type": "application/json",
    };

    // Poll an already-submitted job
    if (requestId) {
      const statusRes = await fetch(
        `https://queue.fal.run/${endpoint}/requests/${requestId}/status`,
        { headers }
      );
      const statusData = await statusRes.json();

      if (!statusRes.ok) {
        return res.status(statusRes.status).json(statusData);
      }

      if (statusData.status !== "COMPLETED") {
        return res.status(200).json({
          status: statusData.status,
          requestId,
          model: endpoint,
        });
      }

      const resultRes = await fetch(
        `https://queue.fal.run/${endpoint}/requests/${requestId}`,
        { headers }
      );
      const resultData = await resultRes.json();

      if (!resultRes.ok) {
        return res.status(resultRes.status).json(resultData);
      }

      const videoUrl =
        resultData?.video?.url ||
        resultData?.output?.url ||
        resultData?.url ||
        null;

      return res.status(200).json({
        status: "COMPLETED",
        videoUrl,
        raw: resultData,
      });
    }

    // Submit a new image-to-video job
    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({ error: "Missing prompt" });
    }
    if (!imageUrl || typeof imageUrl !== "string") {
      return res.status(400).json({ error: "Missing image upload" });
    }

    const payload = {
      prompt,
      image_url: imageUrl,
    };

    if (aspectRatio === "9:16" || aspectRatio === "16:9") {
      payload.aspect_ratio = aspectRatio;
    }

    const submitRes = await fetch(`https://queue.fal.run/${endpoint}`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });

    const submitData = await submitRes.json();
    if (!submitRes.ok) {
      return res.status(submitRes.status).json(submitData);
    }

    return res.status(202).json({
      status: "IN_QUEUE",
      requestId: submitData.request_id,
      model: endpoint,
    });
  } catch (err) {
    return res.status(500).json({ error: "Video generation failed" });
  }
}
