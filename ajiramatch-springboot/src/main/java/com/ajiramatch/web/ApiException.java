package com.ajiramatch.web;

import org.springframework.http.HttpStatus;

/** Error carrying an i18n key that the frontend translates (e.g. "err_login"). */
public class ApiException extends RuntimeException {
    public final HttpStatus status;

    public ApiException(HttpStatus status, String key) {
        super(key);
        this.status = status;
    }
}
