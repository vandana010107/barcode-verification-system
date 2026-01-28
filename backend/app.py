from datetime import datetime
from flask import Flask, request, jsonify
from flask_cors import CORS
from pymongo import MongoClient

app = Flask(__name__)
CORS(app)

# ---------------- MongoDB Setup ----------------
client = MongoClient("mongodb://localhost:27017/")

# Admin-added parts
admin_db = client["barcode_system"]
admin_parts = admin_db["parts"]
scan_history = admin_db["scan_history"]

# Preloaded parts (optional)
preloaded_db = client["auto_parts"]
preloaded_parts = preloaded_db["parts"]

# ---------------- VERIFY BARCODE ----------------
@app.route("/verify", methods=["POST"])
def verify_barcode():
    data = request.json
    barcode_input = str(data.get("barcode", "")).strip()

    if not barcode_input:
        return jsonify({"error": "No barcode provided"}), 400

    try:
        barcode_number = int(barcode_input)
    except:
        barcode_number = None

    part = preloaded_parts.find_one({
        "$or": [{"barcode": barcode_input}, {"barcode": barcode_number}]
    })

    source = "preloaded"

    if not part:
        part = admin_parts.find_one({"barcode": barcode_input})
        source = "admin"

    scan_count = scan_history.count_documents({"barcode": barcode_input}) + 1
    scan_time = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    if part:
        result = {
            "product_name": part.get("part_name", "Unknown"),
            "part_id": barcode_input,
            "manufacturer": part.get("manufacturer", "Unknown"),
            "batch_no": part.get("batch", "BATCH-" + barcode_input[-4:]),
            "manufacture_date": part.get("manufacture_date", "2024-01-01"),
            "status": part.get("status", "Genuine").capitalize(),
            "scan_count": scan_count
        }
    else:
        result = {
            "product_name": "Unknown",
            "part_id": barcode_input,
            "manufacturer": "Unknown",
            "batch_no": "N/A",
            "manufacture_date": "N/A",
            "status": "Fake",
            "scan_count": scan_count
        }

    scan_history.insert_one({
        "barcode": barcode_input,
        "status": result["status"],
        "time": scan_time
    })

    return jsonify(result)

# ---------------- GET ALL PARTS ----------------
@app.route("/parts", methods=["GET"])
def get_parts():
    parts_list = []
    for part in admin_parts.find():
        parts_list.append({
            "barcode": part.get("barcode"),
            "part_name": part.get("part_name"),
            "manufacturer": part.get("manufacturer"),
            "status": part.get("status", "Genuine")
        })
    return jsonify(parts_list)

# ---------------- ADD PART ----------------
@app.route("/add-part", methods=["POST"])
def add_part():
    data = request.json
    barcode = data.get("barcode", "").strip()
    name = data.get("name", "").strip()
    manufacturer = data.get("brand", "").strip()
    status = data.get("status", "Genuine").capitalize()

    if not barcode or not name or not manufacturer:
        return jsonify({"error": "All fields are required"}), 400

    # Check if part already exists
    existing = admin_parts.find_one({"barcode": barcode})
    if existing:
        return jsonify({"error": "Part with this barcode already exists"}), 400

    admin_parts.insert_one({
        "barcode": barcode,
        "part_name": name,
        "manufacturer": manufacturer,
        "status": status
    })

    return jsonify({"message": f"✅ Part '{name}' added successfully!"})

# ---------------- DELETE PART ----------------
@app.route("/delete-part", methods=["POST"])
def delete_part():
    data = request.json
    barcode = data.get("barcode", "").strip()

    if not barcode:
        return jsonify({"error": "Barcode is required"}), 400

    result = admin_parts.delete_one({"barcode": barcode})
    if result.deleted_count == 0:
        return jsonify({"error": "Part not found"}), 404

    return jsonify({"message": f"✅ Part with barcode '{barcode}' deleted successfully!"})

# ---------------- START SERVER ----------------
if __name__ == "__main__":
    app.run(debug=True)
