from flask import jsonify


def ok(data=None, message: str = "Success", status: int = 200, meta: dict | None = None):
    payload = {
        "success": True,
        "message": message,
        "data": data if data is not None else {},
    }
    if meta is not None:
        payload["meta"] = meta
    return jsonify(payload), status


def created(data=None, message: str = "Created successfully"):
    return ok(data=data, message=message, status=201)


def error(message: str = "Something went wrong", status: int = 400, errors=None):
    payload = {
        "success": False,
        "message": message,
        "data": None,
    }
    if errors is not None:
        payload["errors"] = errors
    return jsonify(payload), status
