import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from './api-base-url.token';

describe('US-007 S5 API base URL by platform', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('uses same-origin /api in the browser', () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'browser' }] });
    expect(TestBed.inject(API_BASE_URL)).toBe('/api');
  });

  it('uses the absolute backend URL on the server so prerender can fetch brands', () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    expect(TestBed.inject(API_BASE_URL)).toBe('http://127.0.0.1:3001/api');
  });
});
