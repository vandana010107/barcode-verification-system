// ------------------- Load Parts -------------------
function loadParts() {
    fetch("http://127.0.0.1:5000/parts")
    .then(res => res.json())
    .then(data => {
        const table = document.getElementById("partsTable");
        table.innerHTML = "";
        data.forEach(part => {
            table.innerHTML += `
                <tr>
                    <td>${part.barcode}</td>
                    <td>${part.part_name}</td>
                    <td>${part.manufacturer}</td>
                    <td>${part.status.charAt(0).toUpperCase() + part.status.slice(1)}</td>
                    <td><button onclick="deletePart('${part.barcode}')">Delete</button></td>
                </tr>
            `;
        });
    });
}

// ------------------- Add Part -------------------
function addPart() {
    const barcode = document.getElementById("barcode").value.trim();
    const name = document.getElementById("name").value.trim();
    const brand = document.getElementById("brand").value.trim();
    const status = document.getElementById("status").value;

    if(!barcode || !name || !brand) {
        alert("⚠ Please fill all fields");
        return;
    }

    fetch("http://127.0.0.1:5000/add-part", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ barcode, name, brand, status })
    })
    .then(res => res.json())
    .then(data => {
        alert(data.message);
        loadParts();
        loadScanHistory();
    });
}

// ------------------- Delete Part -------------------
function deletePart(barcode) {
    fetch("http://127.0.0.1:5000/delete-part", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ barcode })
    })
    .then(res => res.json())
    .then(data => {
        alert(data.message);
        loadParts();
        loadScanHistory();
    });
}

// ------------------- Load Scan History -------------------
function loadScanHistory() {
    fetch("http://127.0.0.1:5000/scan-history")
    .then(res => res.json())
    .then(data => {
        const table = document.getElementById("historyTable");
        table.innerHTML = "";
        data.reverse().forEach(h => {
            table.innerHTML += `
                <tr>
                    <td>${h.barcode}</td>
                    <td>${h.result}</td>
                    <td>${h.time}</td>
                </tr>
            `;
        });
    });
}

// ------------------- Auto-load -------------------
window.onload = function() {
    loadParts();
    loadScanHistory();
};
