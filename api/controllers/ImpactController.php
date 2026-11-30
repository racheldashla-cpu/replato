<?php
final class ImpactController
{
    public static function summary(): void
    {
        Response::ok(['impact' => Impact::summary()]);
    }
}
