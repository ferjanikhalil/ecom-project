<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use App\Models\Address;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        // Use updateOrCreate so re-running the seeder will also reset the password
        // Note: the User model casts 'password' => 'hashed' so we provide the plain password here
        $admin = User::updateOrCreate(
            ['email' => 'admin@example.com'],
            [
                'name' => 'Admin',
                'password' => 'password',
                'role' => 'admin',
                'phone' => '0100000000'
            ]
        );

        // create or update a default address for the admin
        if (class_exists(Address::class)) {
            $admin->addresses()->updateOrCreate(
                ['address_line_1' => '123 Admin St'],
                [
                    'first_name' => 'Admin',
                    'last_name' => 'User',
                    'type' => 'billing',
                    'city' => 'Adminville',
                    'state' => 'AdminState',
                    'postal_code' => '00000',
                    'country' => 'Adminland',
                    'is_default' => true,
                ]
            );
        }
    }
}
