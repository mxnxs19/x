import crypto from "crypto";
import { v4 as uuidv4 } from "uuid";

export async function handler(event) {
  const placa = event.queryStringParameters?.placa?.toUpperCase();
  if (!placa) {
    return { statusCode: 400, body: JSON.stringify({ error: "Parâmetro 'placa' obrigatório" }) };
  }

  // ======== Headers dinâmicos ========
  const timestamp = Date.now().toString();
  const sessionId = uuidv4().slice(0, 16);
  const data = `189.45.12.34${timestamp}${sessionId}`;
  const geolocation = crypto.createHash("md5").update(data).digest("hex");

  const traceId = uuidv4().replace(/-/g, "");
  const spanId = uuidv4().replace(/-/g, "").slice(0, 16);
  const traceparent = `00-${traceId}-${spanId}-01`;

  const nrData = {
    v: [0, 2],
    d: {
      ty: "Mobile",
      ac: "3293290",
      ap: "594525522",
      tr: traceId,
      id: spanId,
      ti: Date.now(),
      tk: "3293290",
    },
  };
  const newrelic = Buffer.from(JSON.stringify(nrData)).toString("base64").replace(/=+$/, "");
  const tracestate = `3293290@nr=0-2-3293290-594525522-${spanId}----${timestamp}`;

  const headers = {
    "User-Agent": "Dart/3.10 (dart:io)",
    tracestate,
    "zapay-geolocation": geolocation,
    newrelic,
    traceparent,
    "z-authorization": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2ODQxNDU2IiwiYXVkIjoiSkZWUEp1MEhDM2EzUkl4b0ExNVdhdEd5SmRIOTdCZ2kiLCJpc3MiOiJodHRwOmxvY2FsaG9zdDo4MDAwLyIsImlhdCI6MTc2NzQwNDk2NC4wOTcxNSwianRpIjoiYzQ3ZThkZWEtZjhlMi00MjY5LTkyNmUtOTE2NTU1Y2Y0OTUxIiwiaXAiOm51bGx9.vCHNi2R8LRwm18qTKbJr2WwDAPaAmypB7_khwJa2p7E", // <== coloque seu JWT válido aqui
    "Content-Type": "application/json",
  };

  // ======== Payload da consulta ========
  const payload = {
    license_plate: placa,
    customer: {
      userId: "zapay-blissey|6841456",
      email: "edsonss@gmail.com",
      phone: "119842559384",
      app_version: "2.8.81",
      name: "lucas silva",
    },
  };

  try {
    const response = await fetch("https://app-api.usezapay.com.br/zapi/v4/debts/", {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    // ======== Processa resultado ========
    const vehicle = data.vehicle || {};
    const debits = data.debts || [];
    const protocol = data.protocol || "N/A";

    return {
      statusCode: 200,
      body: JSON.stringify({
        vehicle,
        debits,
        protocol,
      }, null, 2),
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message }),
    };
  }
}
