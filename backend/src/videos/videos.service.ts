

import {
  Injectable,
  InternalServerErrorException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class VideosService {
  constructor(private config: ConfigService) {}

  private get apiKey(): string {
    const key = this.config.get<string>('JSON2VIDEO_API_KEY');

    if (!key) {
      throw new InternalServerErrorException(
        'JSON2VIDEO_API_KEY is missing.',
      );
    }

    return key;
  }

  private async apiRequest(
    url: string,
    options: RequestInit = {},
  ) {
    const response = await fetch(url, {
      ...options,
      headers: {
        'x-api-key': this.apiKey,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new BadRequestException({
        message: 'JSON2Video API request failed.',
        status: response.status,
        details: data,
      });
    }

    return data;
  }

  async getConnectionStatus() {
    await this.apiRequest(
      'https://api.json2video.com/v2/movies',
      { method: 'GET' },
    );

    return {
      connected: true,
      provider: 'JSON2Video',
      message: 'API authentication successful.',
    };
  }

  async createVideo(prompt: string, duration = 5) {
    if (!prompt?.trim()) {
      throw new BadRequestException('Please enter a video script.');
    }

    if (duration < 5 || duration > 60) {
      throw new BadRequestException(
        'Duration must be between 5 and 60 seconds.',
      );
    }

    const movie = {
      resolution: 'full-hd',
      scenes: [
        {
          duration,
          elements: [
            {
              type: 'text',
              text: prompt.trim(),
              duration,
              style: '001',
            },
          ],
        },
      ],
    };

    return this.apiRequest(
      'https://api.json2video.com/v2/movies',
      {
        method: 'POST',
        body: JSON.stringify(movie),
      },
    );
  }

  async getVideoStatus(projectId: string) {
    if (!projectId?.trim()) {
      throw new BadRequestException('Project ID is required.');
    }

    const data = await this.apiRequest(
      `https://api.json2video.com/v2/movies?project=${encodeURIComponent(projectId)}`,
      { method: 'GET' },
    );

    if (!data?.movie) {
      throw new NotFoundException('Video project not found.');
    }

    return data.movie;
  }
}
