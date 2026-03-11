- Secret Pastebin - End-to-End Encrypted Sharing

 A secure web platform for sharing encrypted text notes. This project focuses on privacy by ensuring that data is encrypted on the client side before it ever reaches the server featuring self-destructing capabilities.

 - Tech Stack

 Frontend: HTML5 Tailwind CSS JavaScript (Web Crypto API)

Backend: Node.js Express.js.

Database: MongoDB (using Mongoose).

DevOps: Docker Docker Compose.

- Getting Started

1- Prerequisites

Install Docker and Docker Compose.

2- Deployment

Run the following command in the project root:

docker-compose up --build

3- Accessing the App

Open your browser and navigate to:
http://localhost:3000

-System Architecture & Security Logic
1. Encryption Workflow
When a user saves a note:

A random 256-bit AES key is generated in the browser.

The text is encrypted locally using the Web Crypto API.

The encrypted ciphertext is sent to the server.

The server returns a unique UID.

The final URL is constructed as: http://domain.com/?id=UID#KEY.

The "Fragment Identifier" Advantage
The decryption key follows the # symbol. This is critical because Fragment Identifiers are never sent to the server in HTTP requests. This ensures the server remains "Zero-Knowledge."




-




