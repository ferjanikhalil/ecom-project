<?php
namespace App\Http\Controllers\API\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        if (! $user || ! method_exists($user, 'isAdmin') || ! $user->isAdmin()) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $customers = User::where('role', '!=', 'admin')
            ->orderBy('created_at', 'desc')
            ->get(['id','name','email','phone','created_at']);

        return response()->json(['data' => $customers], 200);
    }

    public function destroy(Request $request, $identifier)
    {
        $actor = $request->user();
        if (! $actor || ! method_exists($actor, 'isAdmin') || ! $actor->isAdmin()) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        if (is_numeric($identifier)) {
            $user = User::find($identifier);
        } elseif (filter_var(urldecode($identifier), FILTER_VALIDATE_EMAIL)) {
            $user = User::where('email', urldecode($identifier))->first();
        } else {
            // try by slug or name
            $user = User::where('name', urldecode($identifier))->first();
        }

        if (! $user) {
            return response()->json(['message' => 'User not found'], 404);
        }

        if ($user->id === $actor->id) {
            return response()->json(['message' => 'Cannot delete yourself'], 400);
        }

        // Perform delete (soft delete if model uses SoftDeletes)
        try {
            $user->delete();
            \Illuminate\Support\Facades\Log::info('Admin user deleted', ['actor_id' => $actor->id, 'target_id' => $user->id]);
            return response()->json(['message' => 'User deleted'], 200);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Failed to delete user', ['error' => $e->getMessage()]);
            return response()->json(['message' => 'Failed to delete user'], 500);
        }
    }
}
