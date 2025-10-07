// src/controllers/cowController.js

import Cow from "../models/Cow.js";
import { uploadFileToR2 } from "../services/r2Service.js";

/**
 * Generate a unique 7-digit cowId
 */
const generateUniqueCowId = async () => {
  const randomId = Math.floor(1000000 + Math.random() * 9000000);
  const existingCow = await Cow.findOne({ cowId: randomId });
  return existingCow ? generateUniqueCowId() : randomId;
};

/**
 * Create Cow(s)
 * If req.body.data exists (sent as a JSON string), parse it.
 * If req.files exist, upload each file and store the resulting URLs in the 'photos' field.
 */
export const createCow = async (req, res) => {
  try {
    let bodyData = req.body;
    if (req.body.data) {
      try {
        bodyData = JSON.parse(req.body.data);
      } catch (parseError) {
        console.error("Error parsing JSON from req.body.data:", parseError);
        return res.status(400).json({ error: "Invalid JSON data format" });
      }
    }

    // If not bulk (single cow)
    if (!Array.isArray(bodyData)) {
      let photoUrls = [];
      if (req.files && req.files.length > 0) {
        for (const file of req.files) {
          const fileName = `${file.originalname}_${Date.now()}`;
          try {
            const url = await uploadFileToR2(
              file.buffer,
              fileName,
              file.mimetype,
            );
            photoUrls.push(url);
          } catch (uploadError) {
            console.error("Error uploading file:", uploadError);
            return res.status(500).json({ error: "File upload failed" });
          }
        }
      }
      const cowId = await generateUniqueCowId();
      const cowData = {
        ...bodyData,
        cowId,
        photos: photoUrls.length
          ? photoUrls
          : bodyData.photos
            ? bodyData.photos
            : [],
      };
      const cow = new Cow(cowData);
      await cow.save();
      return res.status(201).json({ data: cow });
    } else {
      // Bulk Cow Creation:
      const cowsData = await Promise.all(
        bodyData.map(async (item, index) => {
          const cowId = await generateUniqueCowId();
          // Group files for this cow by matching fieldname "images-{index}"
          const cowFiles = req.files.filter(
            (file) => file.fieldname === `images-${index}`,
          );
          let photoUrls = [];
          for (const file of cowFiles) {
            const fileName = `${file.originalname}_${Date.now()}`;
            try {
              const url = await uploadFileToR2(
                file.buffer,
                fileName,
                file.mimetype,
              );
              photoUrls.push(url);
            } catch (uploadError) {
              console.error("Error uploading file:", uploadError);
              throw new Error("File upload failed");
            }
          }
          return {
            ...item,
            cowId,
            photos: photoUrls.length
              ? photoUrls
              : item.photos
                ? item.photos
                : [],
          };
        }),
      );

      const cows = await Cow.insertMany(cowsData);
      return res.status(201).json({ data: cows });
    }
  } catch (error) {
    console.error("createCow error:", error);
    return res.status(500).json({ error: error.message });
  }
};

/**
 * Get Cows with search, filtering, sorting, and pagination.
 * Query parameters:
 * - page: Page number (default: 1)
 * - limit: Items per page (default: 20)
 * - sort: Field to sort by (default: "name")
 * - name: (optional) Search cows by name (case-insensitive)
 * - adopted: (optional) "true" or "false" to filter by adoptionStatus
 * - gender: (optional) "Male" or "Female" to filter by gender
 * - calf: (optional) "true" or "false" to filter by calf status
 * - specialCare: (optional) "true" or "false" to filter by specialCare status
 */
export const getCows = async (req, res) => {
  try {
    const { page = 1, limit = 20, sort = "name", ...filters } = req.query;

    const query = {};

    // Range key map (key in query -> field in DB)
    const rangeFields = {
      ageMin: "age",
      ageMax: "age",
      weightMin: "weight",
      weightMax: "weight",
      dobFrom: "dateOfBirth",
      dobTo: "dateOfBirth",
    };

    for (const key in filters) {
      const value = filters[key];

      // Handle ranges
      if (rangeFields[key]) {
        const field = rangeFields[key];
        query[field] = query[field] || {};

        if (key.endsWith("Min") || key.endsWith("From")) {
          query[field]["$gte"] = isNaN(value) ? value : Number(value);
        } else if (key.endsWith("Max") || key.endsWith("To")) {
          query[field]["$lte"] = isNaN(value) ? value : Number(value);
        }

        // Handle name (partial match)
      } else if (key === "name") {
        query[key] = { $regex: value, $options: "i" };

        // Handle boolean values
      } else if (value === "true" || value === "false") {
        query[key] = value === "true";

        // Handle numbers
      } else if (!isNaN(value)) {
        query[key] = Number(value);

        // Handle default (string match)
      } else {
        query[key] = value;
      }
    }

    const skip = (Number(page) - 1) * Number(limit);
    const cows = await Cow.find(query)
      .sort(sort)
      .skip(skip)
      .limit(Number(limit));

    const total = await Cow.countDocuments(query);

    return res.json({
      data: cows,
      meta: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("getCows error:", error);
    return res.status(500).json({ error: error.message });
  }
};

/**
 * Get a specific cow by ID.
 */
export const getCowById = async (req, res) => {
  try {
    const cow = await Cow.findById(req.params.id);
    if (!cow) return res.status(404).json({ error: "Cow not found" });
    return res.json({ data: cow });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

export const updateCow = async (req, res) => {
  try {
    let bodyData = req.body;
    if (req.body.data) {
      try {
        bodyData = JSON.parse(req.body.data);
      } catch (parseError) {
        console.error("Error parsing JSON in updateCow:", parseError);
        return res.status(400).json({ error: "Invalid JSON data" });
      }
    }

    if (req.files && req.files.length > 0) {
      let photoUrls = [];
      for (const file of req.files) {
        const fileName = `${Date.now()}_${file.originalname}`;
        try {
          const url = await uploadFileToR2(
            file.buffer,
            fileName,
            file.mimetype,
          );
          photoUrls.push(url);
        } catch (uploadError) {
          console.error("Error uploading file in updateCow:", uploadError);
          return res.status(500).json({ error: "File upload failed" });
        }
      }
      bodyData.photos = photoUrls;
    }

    const cow = await Cow.findByIdAndUpdate(req.params.id, bodyData, {
      new: true,
    });
    if (!cow) return res.status(404).json({ error: "Cow not found" });
    return res.json({ data: cow });
  } catch (error) {
    console.error("updateCow error:", error);
    return res.status(500).json({ error: error.message });
  }
};

/**
 * Delete a cow by ID.
 */
export const deleteCow = async (req, res) => {
  try {
    const cow = await Cow.findByIdAndDelete(req.params.id);
    if (!cow) return res.status(404).json({ error: "Cow not found" });
    return res.json({ message: "Cow deleted successfully" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};
