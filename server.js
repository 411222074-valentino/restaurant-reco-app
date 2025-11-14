const express = require("express");
const app = express();
require("dotenv").config();

const recoRoutes = require("./routes/recoRoutes");

app.use(express.json());
app.use("/api/recommendations", recoRoutes);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log("🚀 Server running on port " + PORT);
});
