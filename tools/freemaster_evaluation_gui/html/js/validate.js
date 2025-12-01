/*
 *  Copyright 2024-2025 NXP
 *
 *  NXP Proprietary. This software is owned or controlled by NXP and may only be
 *  used strictly in accordance with the applicable license terms.  By expressly
 *  accepting such terms or by downloading, installing, activating and/or
 *  otherwise using the software, you are agreeing that you have read, and that
 *  you agree to comply with and are bound by, such license terms.  If you do not
 *  agree to be bound by the applicable license terms, then you may not retain,
 *  install, activate or otherwise use the software.
 */
 
/*
 * validate.js
 *
 * v2.0.0
 *
 * Javascript file for the UBX100 FreeMASTER evaluation GUI application.
 */

function TxDataValidator(id, input) {
    let format = document.getElementById(("txformat").concat(id+1)).querySelector("input[type='radio']:checked").value;

    if (format === "Hex")
    {
        let regex=/^\s*([A-Fa-f0-9]\s*)+$/;
        if (!input.value.match(regex))
        {
            input.value = input.oldvalue;
        }
    }
    let arrayData = DeFormatData(input.value, format);
    if (arrayData.length > 253)
    {
        arrayData = arrayData.slice(0, 253);
    }
    input.value = FormatData(arrayData, format);
}

function FrameCountLimiter(input) {
    let regex=/^[0-9]+$/;
    if (!input.value.match(regex))
    {
        input.value = input.oldvalue;
    }

    if (input.value < 0)
    {
        input.value = 0;
    }
    if (input.value > 255)
    {
        input.value = 255;
    }
}

function PeriodLimiter(input) {
    let regex=/^[0-9]+$/;
    if (!input.value.match(regex))
    {
        input.value = input.oldvalue;
    }

    if (input.value < 100)
    {
        input.value = 100;
    }

    if (input.value > 4294967295) // Max Value of uint32_t
    {
        input.value = 4294967295;
    }
}

function FrequencyLimiter(input) {
    let regex=/^[0-9]+$/;
    if (!input.value.match(regex))
    {
        input.value = input.oldvalue;
    }

    if (input.value < 860000000) input.value = 860000000;
    if (input.value > 930000000) input.value = 930000000;
}

function PowerLimiter(input) {
    let regex=/^[0-9]+$/;
    if (!input.value.match(regex))
    {
        input.value = input.oldvalue;
    }

    if (input.value < 0) input.value = 0;
    if (input.value > 255) input.value = 255;
}

// Deformat TX/RX data from decimal, hexadecimal or string representation to Char Array
function DeFormatData(data, format) {
    let hexArray;
    switch (format) {
        case "Hex":
            data = data.replace(/[^a-fA-F0-9]/g, "");
            hexArray = data.match(/.{1,2}/g) || [];
            return hexArray.map((byte) => parseInt(byte, 16));
        case "String":
            return Array.from(data).map((char) => char.charCodeAt(0));
    }
}

// Display the data to be transmitted and reformat
function FormatData(data, format) {
    switch (format) {
        case "Hex":
            return data.map((byte) => byte.toString(16).padStart(2, "0").toUpperCase()).join(" ");
        case "String":
            return data.map((byte) => String.fromCharCode(byte)).join("");
    }
}