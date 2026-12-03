const assistantService = require('../services/assistant.service');

const askAssistant = async (req, res, next) => {
  try {
    const result = await assistantService.askAssistant(req.body.question, req.user);
    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  askAssistant,
};
