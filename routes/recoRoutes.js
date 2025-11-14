const express = require("express");
const router = express.Router();
const recoService = require("../services/recoService");

router.get("/", async (req, res) => {
    try {
        const { userId, lat, lon, maxDistance = 10 } = req.query;

        if (!userId || !lat || !lon) {
            return res.status(400).json({
                message: "Require userId, lat, lon"
            });
        }

        const recommendations = await recoService.getRecommendations(
            userId,
            parseFloat(lat),
            parseFloat(lon),
            parseInt(maxDistance)
        );

        res.json(recommendations);

    } catch (error) {
        console.error("Error:", error);
        res.status(500).json({
            message: "Server error",
            detail: error
        });
    }
});

module.exports = router;
