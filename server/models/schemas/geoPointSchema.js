import mongoose from 'mongoose';

const geoPointSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['Point'],
      required: [true, 'GeoJSON location type is required'],
    },
    coordinates: {
      type: [Number],
      required: [true, 'GeoJSON coordinates [longitude, latitude] are required'],
      validate: {
        validator(coords) {
          if (!Array.isArray(coords) || coords.length !== 2) {
            return false;
          }
          const [lng, lat] = coords;
          return (
            Number.isFinite(lng) &&
            Number.isFinite(lat) &&
            lng >= -180 &&
            lng <= 180 &&
            lat >= -90 &&
            lat <= 90
          );
        },
        message:
          'Coordinates must be [longitude, latitude] within valid geographic bounds.',
      },
    },
  },
  { _id: false }
);

export default geoPointSchema;
