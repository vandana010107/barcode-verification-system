from datetime import datetime

from flask import Flask, request, jsonify
from flask_cors import CORS
from pymongo import MongoClient

app = Flask(__name__)
CORS(app)

# MongoDB connection
client = MongoClient("mongodb://localhost:27017/")
db = client["barcode_system"]
collection = db["parts"]

# ---------- VERIFY BARCODE ----------
@app.route("/verify", methods=["POST"])
def verify_barcode():
    data = request.json
    barcode = data.get("barcode")

    history = db["scan_history"]

    if not barcode:
        return jsonify({"message": "No barcode provided"})

    part = collection.find_one({"barcode": barcode})

    if part:
        result = "Genuine"
        message = f"Genuine Part: {part['name']}"
    else:
        result = "Fake"
        message = "Fake or Unknown Part"

    # Save scan history
    history.insert_one({
        "barcode": barcode,
        "result": result,
        "time": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    })

    return jsonify({"message": message})

@app.route("/scan-history", methods=["GET"])
def scan_history():
    history = db["scan_history"]
    data = list(history.find({}, {"_id": 0}))
    return jsonify(data)


# ---------- ADMIN ROUTES ----------

@app.route("/add-part", methods=["POST"])
def add_part():
    data = request.json
    collection.insert_one({
        "barcode": data["barcode"],
        "name": data["name"],
        "brand": data["brand"],
        "status": "Genuine"
    })
    return jsonify({"message": "Part added successfully"})

@app.route("/parts", methods=["GET"])
def get_parts():
    parts = []
    for p in collection.find({}, {"_id": 0}):
        parts.append(p)
    return jsonify(parts)

@app.route("/delete-part", methods=["POST"])
def delete_part():
    data = request.json
    collection.delete_one({"barcode": data["barcode"]})
    return jsonify({"message": "Part deleted successfully"})

# ---------- START SERVER ----------
if __name__ == "__main__":
    app.run(debug=True)
