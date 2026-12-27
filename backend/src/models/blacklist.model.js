const mongoose = require('mongoose');

const blacklistTokenSchema = new mongoose.Schema({
  token : {
    type: String,
    required: [true, "Token is required"]
  }
}, {
  timestamps: true
}
 
);

blacklistTokenSchema.index({ token: 1 });
blacklistTokenSchema.index({ createdAt: 1 }, { expireAfterSeconds: 24 * 60 * 60 });

const tokenBlacklistModel = mongoose.model('BlacklistToken', blacklistTokenSchema);

module.exports = tokenBlacklistModel;