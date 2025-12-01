# NXP Application Code Hub

[<img src="https://mcuxpresso.nxp.com/static/icon/nxp-logo-color.svg" width="100"/>](https://www.nxp.com)

## UBX100 FreeMASTER evaluation GUI

The UBX100 FreeMASTER evaluation GUI demo application provides a graphical tool for evaluation of the [OM-UBX100-001][OM-UBX100-001_NXP_LINK] evaluation board. A MCUXpresso project for the [FRDM-MCXN947][FRDM_MCXN947_NXP_LINK] board is provided. Also, a [FreeMASTER lite][FREEMASTER_LITE_LINK] HTML-based GUI for interaction is included. The application uses **Host Radio Modem Library (HRML)** APIs from the [UBX100 SDK][UBX100_SDK_GITHUB_LINK].

The demo is used to evaluate multiple complex RF operations:

- Configuration of the target board including PHY, frequency of operation and transmit power
- Sending a frame with a freely definable payload
- Receiving a frame and displaying the payload and RSSI
- Range testing with RSSI and PER reporting
- Basic wM-Bus sniffer
- Lab evaluation modes such as CW and modulated PN9 transmission

Consult the [UM12150][UM12150_LINK] for details about the **OM-UBX100-001** board, recommended configurations, and details about the FreeMASTER evaluation GUI application.

While it's possible to use a single set of **FRDM-MCXN947** + **OM-UBX100-001** boards for evaluation, two sets are recommended for full evaluation. One set is used as a transmitter and the other as a receiver.

A single computer can be used to control up to 2 sets of boards allowing for compact table testing.

<img src="images/single_pc_setting.svg" alt="Dual board, single PC set-up" width=70% height=70%>

It's also possible to use 2 computers, each controlling a separate set for mobility. Useful for the range testing functionality of the application.

<img src="images/dual_pc_setting.svg" alt="Dual board, dual PC set-up" width=65% height=65%>

#### Boards: FRDM-MCXN947
#### Categories: Wireless Connectivity
#### Peripherals: SPI, TIMER, GPIO
#### Toolchains: MCUXpresso IDE

## Table of Contents

1. [Software](#step1)
2. [Hardware](#step2)
3. [Setup](#step3)
4. [Using the GUI](#step4)
5. [Support](#step5)
7. [Release Notes](#step6)

## 1. Software<a name="step1"></a>

The demo application is delivered as a MCUXpresso project for the **FRDM-MCXN947** board. It uses the **HRML**, which can be found in the **UBX100 SDK**. The GUI is based on **FreeMASTER-Lite**.

- MCUXpresso IDE: [25.6 [Build 136]][MCUXPRESSO_IDE_DOWNLOAD_LINK]
- MCUXpresso SDK: [FRDM-MCXN947 SDK v25.09.00][MCUXPRESSO_SDK_BUILD_LINK]
- UBX100 SDK: [v5.3.0][UBX100_SDK_GITHUB_LINK]
- FreeMASTER Lite: [v1.4.0][FREEMASTER_LITE_DOWNLOAD_LINK]

A simple tool to generate MCUXpresso SDKs for your target FRDM development platform is the [MCUXpresso SDK Builder][SDK_BUILDER_LINK].

It's recommended to have the same version installed in your computer when evaluating this demo. While other versions could work, it's possible that unexpected issues take place or that changes are required.

### 1.1 Repository contents

The following 3 main elements can be found:

- In the [`source`](source/) folder:
  - Contains the demo application MCUXpresso project for the **FRDM-MCXN947** board.
- In the [`bin`](bin/) folder:
  - The compiled MCUXpresso project in `.hex` format (debug and release configurations)
- In the [`tools`](tools/) folder:
  - The **FreeMASTER-Lite based GUI** source files
  - A `.bat` file used to launch the GUI

### 1.2 Project structure

Once imported into MCUXpresso, the Project Explorer section offers a view of the project.

![MCUXpresso project structure](images/mcuxpresso_project_structure.png)

The most important elements are highlighted in green above. A brief explanation is offered in the table below:

| Element | Description |
| --- | --- |
| `hrml\` | Host Radio Modem Library from the [UBX100 SDK][UBX100_SDK_GITHUB_LINK] |
| `main.c` | Provides the application entry point. Provides initialization, processing, and error handling functions. Provides a super loop |
| `ubx100_freemaster_evaluation_gui_app.c/.h` | Implementation of the freemaster evaluation GUI demo |

The project is configured and ready to be built. All relevant include paths have been specified.

> An important note is the preprocessor define `OM_UBX100_001_REV_B=1` found in the project properties. It is used by the **HRML** HAL layer for GPIO selection. No changes are required when using the **OM-UBX100-001** revB board.

![MCUXpresso project properties](images/project_properties.png)

## 2. Hardware<a name="step2"></a>

The following hardware platforms are required:

- 1x [FRDM-MCXN947][FRDM_MCXN947_NXP_LINK]
- 1x [OM-UBX100-001][OM-UBX100-001_NXP_LINK]

> At least 1 set of boards is needed. In order to fully evaluate the demo, it's recommended to use 2 sets of boards. One acting as a receiver and another as the transmitter.

## 3. Setup<a name="step3"></a>

### 3.1 Hardware set up

The steps below assume a single set of boards and a single computer is used. Adjust accordingly if 2 sets of boards are used and if 2 computers are used.

1. Connect the **OM-UBX100-001** board to the **FRDM-MCXN947** through the mikroBUS header.
2. Connect an SMA antenna to the **OM-UBX100-001** board. The antenna must provide a 50 &Omega; impedance and be designed for the band you operate the board at. The board is designed for operation in the 868 MHz to 928 MHz band.
   - The **OM-UBX100-001** board doesn't come with an antenna
   - NXP used the following during development: [Amphenol Procom FLX 400/900-SMA, Product No. 140000214][AMPHENOL_ANTENNA_LINK]
3. Connect the **FRDM-MCXN947** board to your computer using the USB-C cable provided. Ensure you use the port labeled as **MCU-LINK** as it has debug capabilities, including virtual COM features.

<img src="images/OM-UBX100-001_assy_shield_top_2048x1152_edit.png" alt="FRDM-MCXN947 + OM-UBX100-001 assembly" width=800% height=80%>

> In the  image, the **OM-UBX100-001** has the RF shield can mounted. This isn't the default assembly for the board. NXP recommends NOT to use the shield during normal operation.

### 3.2 Updating the firmware in the OM-UBX100-001 board

The **OM-UBX100-001** boards come preprogrammed with the **UBX100 Radio Modem firmware** v5.3.0. This example is published using the same version of the **HRML**, therefore, no updates are required for the firmware in the board.

For details on how to update the UBX100 firmware, refer to the [UBX100 Flashloader demo][UBX100_FLASHLOADER_DEMO_GITHUB_LINK] in the **Application Code Hub GitHub repository**.

### 3.2 Importing the project to the MCUXpresso IDE

Follow the steps below to import the MCUXpresso project from the repository to the MCUXpresso IDE:

1. Clone this repository to a known location on your PC. Take note of this location
2. Ensure that you have the **FRDM-MCXN947 v25.09.0 MCUXpresso SDK** installed in your MCUXpresso IDE
   1. Refer to the following [MCUXpresso IDE Knowledge Base article][MCUXPRESSO_SDK_IMPORT_KBA_LINK] for details
3. In the MCUXpresso IDE, navigate to **File/Import...**
4. In the **Import** pop-up window, select the option **General/Existing  Projects into Workspace**
5. Press the **Next >** button

![Import pop-up window](images/import_pop_up_window.png)

6. In the next step, press the **Browse** button and navigate to the `source` folder of your cloned repository
7. The `.project` file is used to identify a valid project and its properties. You see it listed under the **Projects:** text box
8. Select the option **Copy projects into workspace**
9. Press the **Finish** button

![Import pop-up window continued](images/import_pop_up_window_2.png)

10. The project can now be built and flashed to the target **FRDM-MCXN947** board
11. Press the **down arrow** in the `Build` button from the toolbar and select the desired build configuration. The project builds without warnings or errors
    - *Debug: Optimized for debugging*
    - *Release: Optimized for size*

![Build button](images/build_button.png)

12. In the **Project Explorer** view, the `debug` or `release` folders are now available depending on the used configuration. Inside, the `.axf` file can be found which is used to flash the target board

![Project explorer view after build](images/mcuxpresso_project_build.png)

13. Right-click on the `.axf` file and select the option **Show in >/System Explorer**
14. A window at the location of the file is opened. Take note of the path as it is used during flashing

### 3.3 Flashing the application to an FRDM-MCXN947

Flashing can be done either through the MCUXpresso IDE starting a debug session or by using the **LinkFlash** application. In the section below, programming using **LinkFlash** is explained.

**LinkFlash** is part of the [LinkServer][LINKSERVER_LINK_NXP] package from NXP and it's included in the MCUXpresso installation. It provides a GUI for programming target devices.

Press the Windows key in your computer and look for the **LinkFlash** application and launch it.

- Alternatively you can find the application in the MCUXpresso installation folder: `C:\nxp\MCUXpressoIDE_25.6.136\ide\LinkServer\LinkFlash.exe`

Once the application launches, the **LinkFlash** windows is displayed.

1. If your **FRDM-MCXN947** board is connected to your computer, its debug probe is automatically recognized
2. If not, connect the board and press the **Refresh** button. The probe is listed in the **Probe** text box
3. The **Device** text box is auto populated. Leave the **Protocol** option as SWD
4. Click the **Program** tab
5. Click the **Browse** button and navigate to the location of the `.axf` file to be flashed to the board. The path was identified in the previous [section](#32-importing-the-project-to-the-mcuxpresso-ide)
6. Ensure that the **Mass erase before programming** option is checked
7. Ensure that the **Reset target after programming** option is checked
8. Press the **Program** button
9. The **Log** view displays the operation details
10. If the operation is successful, the message **Operation completed successfully** can be seen in the corner. If the process fails, press the **Program** button again

![LinkFlash steps](images/linkflash_steps.png)

The **FRDM-MCXN947** board has been programmed with the flashloader demo application and it's ready to be executed. If 2 sets of boards are used for evaluation, repeat this process with the second **FRDM-MCXN947** board.

### 3.4 Setting the FreeMASTER Lite environment variable

The GUI `.bat` file launcher assumes that a special environment variable exists that refers to the **FreeMASTER Lite** NodeJs executable. To set it up, follow the steps below:

1. Look for the **Edit the system environment variables** option in your computer
2. Press the ***New...** button
3. In the **New User Variable** window, specify the following:
   - Variable name: `FREEMASTER_LITE`
   - Variable value: installation path of FreeMASTER-lite, the default is `C:\nxp\FreeMASTER Lite x.x.x\FreeMASTER Lite`
4. Press the **OK** button
5. The new environment variable is added

![Adding a new environment variable](images/new_environment_variable.png)

### 3.5 Launching the GUI

1. Navigate to the [tools](tools/) folder in your local clone of the repository
2. Inside the `freemaster_evaluation_gui` folder, you find the `start.bat` file. Double click on it 
3. A console window pops up. Don't close this window while the GUI is under operation

>If a **File exists error** shows up, close the terminal window and relaunch it through the `start.bat` file.

![Windows terminal on GUI launch](images/console.png)

4. After a short time, a browser window with the GUI opens. Your system's default browser is used for this

## 4. Using the GUI<a name="step4"></a>

For further details about the GUI and each of the offered functionalities, refer to the [UM12150][UM12150_LINK]. The following section provides a brief overview.

## 4.1 Settings tab

After the user GUI opens, it automatically searches for connected boards. A valid board must be flashed with the **FreeMASTER evaluation GUI MCUXpresso demo**. Also it must be connected to an **OM-UBX100-001** board.

1. To avoid issues, press the **rescan** button to verify the connected boards. Do it also when a new board is connected for it to be listed
2. In the **Port** section, click the **dropdown list** and select the COM port corresponding to the target **FRDM-MCXN947** board
3. If a 2 board set-up is used, select a board for **Board 1** and another for **Board 2**

> Use the **Windows device manager** to verify the COM port allocated to your board.

![Connecting to the board](images/connection.png)

Once the connection is established, the radio settings can be configured.

1. Select the desired PHY of operation in **Mode** using the dropdown list
2. The **TX frequency** can be freely defined within the range of `860 MHz` to `930` MHz and must be entered in Hz. A default value for each PHY is preloaded
3. The **RX frequency** can also be freely defined in the same range
4. The **TX power** can be defined within the range of `0 to 255`
   - 0 = ~ -10 dBm
   - 255 = ~14 dBm

The configurations set here are used for the other tab functionalities.

> **The available PHYs correspond to standard radio settings (e.g., wM-Bus modes). Selecting a PHY also determines the preamble, syncword, and postamble (if applicable) of the selected PHY.**

![GUI - Settings tab](images/settings.png)

### 4.1 Send/Receive tab

The **Send/Receive tab** can be used to send or receive individual frames. The configurations from the **settings tab** are used.

1. Press the **Receive** button to set the board to RX mode
2. Specify the format (Hex or String) for the frame to be transmitted using the **Input format** radio buttons
3. Enter the payload in the **TX Data** text field
4. Press the **Send** button to send the frame 
5. After receiving a frame, the payload is displayed in the **RX Data** field
6. The display format can be changed using the **Output format** radio buttons

![GUI - Send/Receive tab](images/send_receive.png)

### 4.2 RSSI/PER tab

The **RSSI/PER tab** is used to send a specified number of consecutive frames containing a counter that allows for missing frames to be identified. If a dual computer, dual board set-up is used, range testing can be performed.

1. Configure the number of frames and interframe delay with the **Frame count** and **Period** text boxes.
2. Set one of the boards in RX mode using the **Const Reception** button
3. Begin transmission with the other boards using the **Const Transmission** button
4. The received frames are plotted in the **diagram** based on the counter number and RRSI. An average RSSI is displayed in the **Avg. RSSI** field. The current packet error rate value is displayed in the **PER** field. The number of received frames can be read in the **No. Frames** field
5. All data including the received raw data can be exported to a CSV file using the **Export** button

![GUI - RSSI/PER tab](images/rssi.png)

### 4.3 wM-Bus Sniffer tab

The **wM-Bus Sniffer tab** provides a simple sniffer function. This sniffer decodes and displays the received frames into individual fields according to EN 13757-4 specification. The CRC is also checked. Only valid frames compliant with the specification are displayed.

1. Activate the sniffer function using the **Start Sniffing** button
2. Received frames are then displayed in a table. The CRC is color coded: green is valid, red is invalid. The received data fields are displayed as a pop-up when you click the cell in the **Data** column
3. The table can be cleared using the **Clear** button
4. The data can be exported as a CSV file using the **Export** button

![GUI - wM-Bus Sniffer tab](images/sniffer.png)

### 4.4 Debug tab

The **debug tab** provides some special modes useful for laboratory measurements. The modes are enabled using the **Enable** buttons and disabled using the **Abort** buttons.

1. **Continuous wave**: Sets the device in CW mode
2. **Continuous PN9 frame TX**: The device constantly transmits frames with a PN9 payload. A small delay is introduced between frames
3. **Continuous PN9 modulated wave**: The devices transmits a constant stream of PN9 data

![GUI - Debug tab](images/debug.png)

## 5. Support<a name="step5"></a>

- [UM12034: UBX100 Host Library API User Manual:](documents\UM12034_HostRadioModemLibrary_UserManual.pdf) This document provides details on evaluation hardware, signal routing, API descriptions and, code snippets for basic configuration and bootloader/flashloader use
- [Host Radio Modem Library API Help:](documents\Host_Radio_Modem_Library_API_Help.chm) Compressed HTML help file in the UBX100 SDK with details about the **HRML** API, files, data structures...
- [Getting Started with the OM-UBX100-001 Radio Evaluation Board:][OM_UBX100_001_GS_LINK] For details on **FRDM-MCXN947** and **OM-UBX100-001** set-up
- [UM12150: OM-UBX100-001 radio evaluation board:][UM12150_LINK] For details on the **OM-UBX100-001** radio evaluation board
- [FreeMASTER Knowledge base:][FREEMASTER_KB_NXP_LINK] For articles related to FreeMASTER for further understanding on this NXP tool
- [FreeMASTER Community:][FREEMASTER_COMMUNITY_NXP_LINK] NXP forum with several community threads around FreeMASTER
- [FreeMASTER Lite training:][FREEMASTER_LITE_TRAINING_NXP_LINK] An NXP training on FreeMASTER Lite. Useful for background information on the baseline tool for the GUI of this project

> Both the getting started guide and UM12150 can be found in the [OM-UBX100-001][OM-UBX100-001_NXP_LINK] product page in the *Documentation* section.

Lastly, for detail on the [FRDM-MCXN947][FRDM_MCXN947_NXP_LINK], refer to the *Documentation* section of the board product page.

#### Project Metadata

<!----- Boards ----->
[![Board badge](https://img.shields.io/badge/Board-FRDM&ndash;MCXN947-blue)]()

<!----- Categories ----->
[![Category badge](https://img.shields.io/badge/Category-WIRELESS%20CONNECTIVITY-yellowgreen)](https://mcuxpresso.nxp.com/appcodehub?category=wireless_connectivity)
[![Category badge](https://img.shields.io/badge/Category-USER%20INTERFACE-yellowgreen)](https://mcuxpresso.nxp.com/appcodehub?category=ui)
[![Category badge](https://img.shields.io/badge/Category-INDUSTRIAL-yellowgreen)](https://mcuxpresso.nxp.com/appcodehub?category=industrial)

<!----- Peripherals ----->
[![Peripheral badge](https://img.shields.io/badge/Peripheral-SPI-yellow)](https://mcuxpresso.nxp.com/appcodehub?peripheral=spi)

<!----- Toolchains ----->
[![Toolchain badge](https://img.shields.io/badge/Toolchain-MCUXPRESSO%20IDE-orange)](https://mcuxpresso.nxp.com/appcodehub?toolchain=mcux)

Questions regarding the content/correctness of this example can be entered as Issues within this GitHub repository.

>**Warning**: For more general technical questions regarding NXP Microcontrollers and the difference in expected functionality, enter your questions on the [NXP Community Forum](https://community.nxp.com/)

[![Follow us on Youtube](https://img.shields.io/badge/Youtube-Follow%20us%20on%20Youtube-red.svg)](https://www.youtube.com/NXP_Semiconductors)
[![Follow us on LinkedIn](https://img.shields.io/badge/LinkedIn-Follow%20us%20on%20LinkedIn-blue.svg)](https://www.linkedin.com/company/nxp-semiconductors)
[![Follow us on Facebook](https://img.shields.io/badge/Facebook-Follow%20us%20on%20Facebook-blue.svg)](https://www.facebook.com/nxpsemi/)
[![Follow us on Twitter](https://img.shields.io/badge/X-Follow%20us%20on%20X-black.svg)](https://x.com/NXP)

## 6. Release Notes<a name="step6"></a>
| Version | Description / Update                           | Date                        |
|:-------:|------------------------------------------------|----------------------------:|
| 2.0.0     | Initial release on Application Code Hub        | December 17<sup>th</sup> 2025 |

[OM-UBX100-001_NXP_LINK]: https://www.nxp.com/design/design-center/development-boards-and-designs/OM-UBX100-001
[FRDM_MCXN947_NXP_LINK]: https://www.nxp.com/design/design-center/development-boards-and-designs/FRDM-MCXN947
[FREEMASTER_LITE_LINK]: https://www.nxp.com/design/design-center/software/development-software/freemaster-run-time-debugging-tool:FREEMASTER
[UBX100_SDK_GITHUB_LINK]: https://github.com/nxp-appcodehub/gs-ubx100-sdk.git
[UM12150_LINK]: https://docs.nxp.com/bundle/UM12150/page/topics/introduction.html
[MCUXPRESSO_IDE_DOWNLOAD_LINK]: https://nxp.flexnetoperations.com/control/frse/download?element=7549431
[MCUXPRESSO_SDK_BUILD_LINK]: (https://mcuxpresso.nxp.com/builder?hw=FRDM-MCXN947&rel=808)
[FREEMASTER_LITE_DOWNLOAD_LINK]: https://nxp.flexnetoperations.com/control/frse/download?element=13838607
[SDK_BUILDER_LINK]: https://mcuxpresso.nxp.com/
[AMPHENOL_ANTENNA_LINK]: https://amphenolprocom.com/products/portable-antennas/618-flx-400-900-sma
[UBX100_FLASHLOADER_DEMO_GITHUB_LINK]: https://github.com/nxp-appcodehub/dm-ubx100-flashloader.git
[MCUXPRESSO_SDK_IMPORT_KBA_LINK]: https://community.nxp.com/t5/MCUXpresso-IDE-Knowledge-Base/Importing-an-MCUXpresso-SDK-into-MCUXpresso-IDE/ta-p/1101175
[LINKSERVER_LINK_NXP]: https://www.nxp.com/design/design-center/software/development-software/mcuxpresso-software-and-tools-/
[OM_UBX100_001_GS_LINK]: https://www.nxp.com/document/guide/getting-started-with-the-om-ubx100-001-radio-evaluation-board:GS-OM-UBX100-001
[FREEMASTER_KB_NXP_LINK]: https://community.nxp.com/t5/FreeMASTER-Knowledge-Base/tkb-p/freemaster@tkb
[FREEMASTER_COMMUNITY_NXP_LINK]: https://community.nxp.com/t5/FreeMASTER/bd-p/freemaster
[FREEMASTER_LITE_TRAINING_NXP_LINK]: https://www.nxp.com/design/design-center/training/GETTING-STARTED-FREEMASTER-LITE