function verifyPart() {
    const barcode = document.getElementById("barcodeInput").value;
    const resultDiv = document.getElementById("result");

    if (barcode === "") {
        resultDiv.innerHTML = "⚠ Please enter a barcode number";
        resultDiv.style.color = "orange";
        return;
    }

    resultDiv.innerHTML = "🔄 Verifying...";
    resultDiv.style.color = "black";

    // Call backend
    fetch("http://127.0.0.1:5000/verify", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ barcode: barcode })
    })
    .then(response => response.json())
    .then(data => {
        resultDiv.innerHTML = data.message;
        // Change color based on result
        if(data.message.includes("Genuine")) resultDiv.style.color = "green";
        else if(data.message.includes("Defective")) resultDiv.style.color = "orange";
        else resultDiv.style.color = "red";
    })
    .catch(err => {
        resultDiv.innerHTML = "❌ Error connecting to backend";
        resultDiv.style.color = "red";
    });
}
let html5QrCode;

function startScanner() {
    html5QrCode = new Html5Qrcode("reader");

    html5QrCode.start(
        { facingMode: "environment" },
        {
            fps: 10,
            qrbox: 250
        },
        (decodedText) => {
            document.getElementById("scannedCode").innerText = decodedText;

            // Send to backend
            fetch("http://127.0.0.1:5000/verify", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ barcode: decodedText })
            })
            .then(res => res.json())
            .then(data => alert(data.message));

            stopScanner();
        }
    );
}

function stopScanner() {
    if (html5QrCode) {
        html5QrCode.stop();
    }
}
// ---------- ADMIN DASHBOARD ----------

// Load parts on admin page
function loadParts() {
    fetch("http://127.0.0.1:5000/parts")
        .then(res => res.json())
        .then(data => {
            const table = document.getElementById("partsTable");
            if (!table) return;

            table.innerHTML = "";
            data.forEach(part => {
                table.innerHTML += `
                    <tr>
                        <td>${part.barcode}</td>
                        <td>${part.name}</td>
                        <td>${part.brand}</td>
                        <td>
                            <button onclick="deletePart('${part.barcode}')">Delete</button>
                        </td>
                    </tr>
                `;
            });
        });
}

// Add part
function addPart() {
    const barcode = document.getElementById("barcode").value;
    const name = document.getElementById("name").value;
    const brand = document.getElementById("brand").value;

    fetch("http://127.0.0.1:5000/add-part", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ barcode, name, brand })
    })
    .then(res => res.json())
    .then(data => {
        alert(data.message);
        loadParts();
    });
}

// Delete part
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
    });
}

// Auto-load parts if admin page
window.onload = loadParts;
function loadScanHistory() {
    fetch("http://127.0.0.1:5000/scan-history")
        .then(res => res.json())
        .then(data => {
            const table = document.getElementById("historyTable");
            if (!table) return;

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

// Update window load
window.onload = function () {
    loadParts();
    loadScanHistory();
};
