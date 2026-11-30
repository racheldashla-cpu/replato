<?php
final class NotificationController
{
    public static function index(): void
    {
        Response::ok(['notifications' => Notification::all()]);
    }
}
