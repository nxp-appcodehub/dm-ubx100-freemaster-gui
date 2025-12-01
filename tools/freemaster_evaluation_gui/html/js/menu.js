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
 * menu.js
 *
 * v2.0.0
 *
 * Javascript file for the UBX100 FreeMASTER evaluation GUI application.
 */

function OpenTab(source, tab) {
    let tabcont = Array.from(document.getElementsByClassName("tabcont"));
    let tablinks = Array.from(document.getElementsByClassName("tablinks"));
    tabcont.forEach((element) => element.style.display = "none");
    tablinks.forEach((element) => element.className = element.className.replace(" active", ""));
    document.getElementById(tab).style.display = "block";
    source.currentTarget.className += " active";
}