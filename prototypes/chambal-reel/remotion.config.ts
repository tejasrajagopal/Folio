import {Config} from '@remotion/cli/config';
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
Config.setCodec('h264');
Config.setCrf(19);
Config.setOverwriteOutput(true);
Config.setColorSpace('bt709');
