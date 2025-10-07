// src/controllers/donationController.js
import Donation from "../models/Donation.js";

export const getAllDonations = async (req, res) => {
  try {
    const donations = await Donation.find().sort({ createdAt: -1 });
    res.json({ data: donations });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
