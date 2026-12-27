<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate(['email' => ['required', 'email'], 'password' => ['required', 'string']]);
        if (!Auth::guard('web')->attempt($credentials)) {
            throw ValidationException::withMessages(['email' => ['Email atau password tidak sesuai.']]);
        }
        $request->session()->regenerate();
        $user = $request->user();
        if (!$user->is_active) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
            return response()->json(['message' => 'Akun tidak aktif.'], 403);
        }
        return response()->json(['user' => $user]);
    }

    public function me(Request $request): JsonResponse { return response()->json(['user' => $request->user()]); }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
        return response()->json(['message' => 'Berhasil logout.']);
    }
}
