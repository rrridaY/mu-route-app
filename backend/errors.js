// HTTP ステータスを持つエラー
class OperationError extends Error {
    constructor(status, message, details) {
        super(message);
        this.status = status;
        this.details = details;
    }
}

module.exports = { OperationError };
