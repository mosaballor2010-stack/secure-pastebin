async function buildKey() {
    let keySettings = { name: "AES-GCM", length: 256 };
    return await window.crypto.subtle.generateKey(keySettings, true, ["encrypt", "decrypt"]);
}

async function keyToBase64(k) {
    const rawKey = await window.crypto.subtle.exportKey("raw", k);
    const keyArray = new Uint8Array(rawKey);
    let binaryStr = "";
    for (let i = 0; i < keyArray.length; i++) {
        binaryStr += String.fromCharCode(keyArray[i]);
    }
    return btoa(binaryStr);
}

/* I used AI to help with the Web Crypto API implementation below. 
   The logic for merging IV with Encrypted buffer was tricky to get right 
   without memory errors.
*/
async function encryptNote(plainText, encryptionKey) {
    let textEncoder = new TextEncoder();
    let initializationVector = window.crypto.getRandomValues(new Uint8Array(12));
    
    let encryptedBuffer = await window.crypto.subtle.encrypt(
        { name: "AES-GCM", iv: initializationVector }, 
        encryptionKey, 
        textEncoder.encode(plainText)
    );

    let combinedData = new Uint8Array(initializationVector.length + encryptedBuffer.byteLength);
    combinedData.set(initializationVector);
    combinedData.set(new Uint8Array(encryptedBuffer), 12);
    
    let finalBase64 = "";
    const uintArray = new Uint8Array(combinedData);
    for (let j = 0; j < uintArray.length; j++) {
        finalBase64 += String.fromCharCode(uintArray[j]);
    }
    return btoa(finalBase64);
}

async function decryptNote(encodedData, encodedKey) {
    try {
        const dataBytes = new Uint8Array(atob(encodedData).split("").map(c => c.charCodeAt(0)));
        const keyBytes = new Uint8Array(atob(encodedKey).split("").map(c => c.charCodeAt(0)));
        
        const ivPart = dataBytes.slice(0, 12);
        const secretPart = dataBytes.slice(12);
        
        const importedKey = await window.crypto.subtle.importKey(
            "raw", keyBytes, { name: "AES-GCM" }, false, ["decrypt"]
        );

        const decryptedBuffer = await window.crypto.subtle.decrypt(
            { name: "AES-GCM", iv: ivPart }, importedKey, secretPart
        );
        
        return new TextDecoder().decode(decryptedBuffer);
    } catch (err) {
        throw new Error("Failed to unlock message");
    }
}

async function sendData() {
    const box = document.getElementById('text-input');
    const timeVal = document.getElementById('expiry-select');
    const burnVal = document.getElementById('burn-checkbox');

    if (!box.value.trim()) return alert("Please enter text!");

    try {
        const theKey = await buildKey();
        const encryptedMsg = await encryptNote(box.value, theKey);
        const keyForUrl = await keyToBase64(theKey);

        const request = await fetch('/api/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                content: encryptedMsg,
                burn: burnVal.checked,
                expiry: parseInt(timeVal.value)
            })
        });

        const responseData = await request.json();
        if (responseData.id) {
            const myLink = window.location.origin + "/?id=" + responseData.id + "#" + keyForUrl;
            document.getElementById('result-area').classList.remove('hidden');
            document.getElementById('result-url').innerText = myLink;
        }
    } catch (error) {
        alert("Server error.");
    }
}

async function checkIncoming() {
    const urlInfo = new URLSearchParams(window.location.search);
    const noteId = urlInfo.get("id");
    const keyPart = window.location.hash.substring(1);

    if (noteId && keyPart) {
        document.getElementById('create-section').classList.add('hidden');
        document.getElementById('view-section').classList.remove('hidden');

        try {
            const apiRes = await fetch("/api/get/" + noteId);
            if (!apiRes.ok) {
                document.getElementById('status-msg').innerText = "❌ Expired or not found.";
                return;
            }

            const json = await apiRes.json();
            const originalText = await decryptNote(json.content, keyPart);
            
            document.getElementById('status-msg').classList.add('hidden');
            document.getElementById('message-area').classList.remove('hidden');
            document.getElementById('decrypted-text').innerText = originalText;
        } catch (fail) {
            document.getElementById('status-msg').innerText = "❌ Broken link.";
        }
    }
}

window.onload = function() {
    checkIncoming();
    const saveButton = document.getElementById('save-btn');
    if (saveButton) saveButton.onclick = sendData;
};