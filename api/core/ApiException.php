<?php
/**
 * Error de negocio controlado por la API.
 * El front controller lo convierte en una respuesta JSON con su código HTTP.
 */
class ApiException extends RuntimeException
{
    public int $status;
    public ?array $details;

    public function __construct(int $status, string $message, ?array $details = null)
    {
        parent::__construct($message);
        $this->status = $status;
        $this->details = $details;
    }
}
