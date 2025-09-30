use linera_sdk::views::{linera_views, MapView, RegisterView, RootView, ViewStorageContext};

use crate::{Passport, TokenId};

/// Основное состояние приложения Passport NFT
#[derive(RootView)]
#[view(context = ViewStorageContext)]
pub struct PassportState {
    /// Словарь всех паспортов: ключ — `token_id`, значение — `Passport`
    pub passports: MapView<TokenId, Passport>,
    /// Общее количество выпущенных паспортов
    pub total_supply: RegisterView<u64>,
}
