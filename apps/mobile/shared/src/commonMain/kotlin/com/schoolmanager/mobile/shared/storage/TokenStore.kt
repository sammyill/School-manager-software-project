package com.schoolmanager.mobile.shared.storage

interface TokenStore {
    fun getToken(): String?
    fun saveToken(token: String)
    fun clearToken()
}

class InMemoryTokenStore : TokenStore {
    private var currentToken: String? = null

    override fun getToken(): String? = currentToken

    override fun saveToken(token: String) {
        currentToken = token
    }

    override fun clearToken() {
        currentToken = null
    }
}
