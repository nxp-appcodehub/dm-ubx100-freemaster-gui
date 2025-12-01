@rem /*
@rem  *  Copyright 2024-2025 NXP
@rem  *
@rem  *  NXP Proprietary. This software is owned or controlled by NXP and may only be
@rem  *  used strictly in accordance with the applicable license terms.  By expressly
@rem  *  accepting such terms or by downloading, installing, activating and/or
@rem  *  otherwise using the software, you are agreeing that you have read, and that
@rem  *  you agree to comply with and are bound by, such license terms.  If you do not
@rem  *  agree to be bound by the applicable license terms, then you may not retain,
@rem  *  install, activate or otherwise use the software.
@rem  */
@rem
@rem /***********************************************************************************/
@rem
@rem /*
@rem  * start.bat 
@rem  *
@rem  * v2.0.0
@rem  *
@rem  * Sample .bat file used to launch the FreeMASTER node JS service as required by the 
@rem  * UBX100 FreeMASTER GUI sample application.
@rem  */

@echo off

if "%FREEMASTER_LITE%"=="" (
    @echo ****************************************************************************************************
    @echo Environment variable "FREEMASTER_LITE" not set. Aborting.
    @echo Set Windows environment variable "FREEMASTER_LITE" to a path where FreeMASTER Lite is installed
    @echo e.g.: "C:\nxp\FreeMASTER Lite x.x.x\FreeMASTER Lite".
    goto error
)

if not exist "%FREEMASTER_LITE%" (
    @echo ****************************************************************************************************
    @echo The path "%FREEMASTER_LITE%" does not exist. Aborting.
    goto error
)

if exist "%FREEMASTER_LITE%\node.exe" (
    set exe=node.exe
    goto start
)
if exist "%FREEMASTER_LITE%\fmlite.exe" (
    set exe=fmlite.exe
    goto start
)

@echo ****************************************************************************************************
@echo FreeMASTER Lite executable not found. Aborting.
goto error

@rem =====================================================================================================
@rem Error scenario.
:error
@echo ****************************************************************************************************
@rem Check if any parameter is passed in to the script otherwise pause it.

if "%~1"=="" (
    @pause
)

exit /b 1

:start
echo Starting node servers
start "" /b "%FREEMASTER_LITE%\%exe%" --no-web_root --no-open_path --no-bonjour -p 8091  > nul
start "" /b "%FREEMASTER_LITE%\%exe%" --no-bonjour --web_root "%~dp0HTML"
echo Exit with 'X'
:run
choice /c:xy /n /t 2 /d:y  > nul
if "%ERRORLEVEL%" == "1" (
  taskkill /IM "%exe%" /F
  @pause
) else (
  goto run
)