pub mod state;
pub use state::PassportState;

use async_graphql::{InputObject, Request, Response, SimpleObject};
use serde::{Deserialize, Serialize};
use linera_base::identifiers::{AccountOwner, ChainId};
use linera_base::data_types::Timestamp;
use linera_sdk::abi::{ContractAbi, ServiceAbi};

/// Типы ABI, разделяемые контрактом и сервисом.
pub struct PassportNftAbi;

impl ContractAbi for PassportNftAbi {
    type Operation = PassportOperation;
    type Response = ();
}

impl ServiceAbi for PassportNftAbi {
    type Query = Request;
    type QueryResponse = Response;
}

/// Идентификатор токена
#[derive(
    Debug,
    Clone,
    Serialize,
    Deserialize,
    PartialEq,
    Eq,
    PartialOrd,
    Ord,
    SimpleObject,
    InputObject,
)]
#[graphql(input_name = "TokenIdInput")]
pub struct TokenId {
    pub id: Vec<u8>,
}

/// Основная структура паспорта
#[derive(Debug, Serialize, Deserialize, Clone, SimpleObject)]
pub struct Passport {
    pub token_id: TokenId,
    pub owner: AccountOwner,
    pub created_at: Timestamp,
    /// Пользовательский запрос, который был передан модели при генерации паспорта
    pub prompt: String,
    /// Результат работы LLM, который сохраняется на цепи вместе с паспортом
    pub story: String,
    pub achievements: Vec<String>,
    pub score: u64,
    pub networks: Vec<ChainId>,
}

/// Mint аргументы
#[derive(Debug, Serialize, Deserialize, InputObject)]
pub struct MintArgs {
    pub token_id: TokenId,
    pub owner: AccountOwner,
    /// Пользовательский запрос для генерации
    pub prompt: String,
    /// Сгенерированный текст паспорта
    pub story: String,
}

/// Transfer аргументы
#[derive(Debug, Serialize, Deserialize, InputObject)]
pub struct TransferArgs {
    pub token_id: TokenId,
    pub new_owner: AccountOwner,
}

/// AddAchievement аргументы
#[derive(Debug, Serialize, Deserialize, InputObject)]
pub struct AddAchievementArgs {
    pub token_id: TokenId,
    pub achievement: String,
}

/// AddNetwork аргументы
#[derive(Debug, Serialize, Deserialize, InputObject)]
pub struct AddNetworkArgs {
    pub token_id: TokenId,
    pub chain_id: ChainId,
}

/// IncreaseScore аргументы
#[derive(Debug, Serialize, Deserialize, InputObject)]
pub struct IncreaseScoreArgs {
    pub token_id: TokenId,
    pub amount: u64,
}

/// Все возможные операции контракта
#[derive(Debug, Serialize, Deserialize)]
pub enum PassportOperation {
    Mint(MintArgs),
    Transfer(TransferArgs),
    AddAchievement(AddAchievementArgs),
    AddNetwork(AddNetworkArgs),
    IncreaseScore(IncreaseScoreArgs),
}
