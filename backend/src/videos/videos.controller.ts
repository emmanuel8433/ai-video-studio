

import {
  Body,
  Controller,
  Get,
  Param,
  Post,
} from '@nestjs/common';

import { VideosService } from './videos.service.js';

@Controller('api/videos')
export class VideosController {
  constructor(private readonly videosService: VideosService) {}

  @Get('account')
  getAccount() {
    return this.videosService.getConnectionStatus();
  }

  @Post('render')
  createVideo(
    @Body() body: {
      prompt: string;
      duration?: number;
    },
  ) {
    return this.videosService.createVideo(
      body.prompt,
      body.duration ?? 5,
    );
  }

  @Get(':projectId')
  getVideoStatus(@Param('projectId') projectId: string) {
    return this.videosService.getVideoStatus(projectId);
  }
}
