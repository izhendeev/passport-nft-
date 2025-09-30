#![cfg_attr(target_arch = "wasm32", no_main)]

use linera_sdk::{
    contract,
    linera_base_types::WithContractAbi,
    views::{RootView, View},
    Contract,
    ContractRuntime,
};

use passport_nft::{Passport, PassportNftAbi, PassportOperation, PassportState};

/// Контракт паспорта
pub struct PassportContract {
    state: PassportState,
    runtime: ContractRuntime<Self>,
}

contract!(PassportContract);

impl WithContractAbi for PassportContract {
    type Abi = PassportNftAbi;
}

impl Contract for PassportContract {
    type Message = ();
    type InstantiationArgument = ();
    type Parameters = ();
    type EventValue = ();

    async fn load(runtime: ContractRuntime<Self>) -> Self {
        let state = PassportState::load(runtime.root_view_storage_context())
            .await
            .expect("Failed to load state");
        PassportContract { state, runtime }
    }

    async fn instantiate(&mut self, _state: Self::InstantiationArgument) {
        self.runtime.application_parameters();
    }

    async fn execute_operation(&mut self, operation: Self::Operation) -> Self::Response {
        match operation {
            PassportOperation::Mint(args) => {
                let exists = self
                    .state
                    .passports
                    .contains_key(&args.token_id)
                    .await
                    .expect("Failed to check passport key");
                assert!(
                    !exists,
                    "passport with the same token id already exists"
                );

                let passport = Passport {
                    token_id: args.token_id,
                    owner: args.owner,
                    created_at: self.runtime.system_time(),
                    prompt: args.prompt,
                    story: args.story,
                    achievements: Vec::new(),
                    score: 0,
                    networks: Vec::new(),
                };
                let token_id = passport.token_id.clone();
                self.state
                    .passports
                    .insert(&token_id, passport)
                    .expect("Failed to insert passport");
                let total_supply = self.state.total_supply.get_mut();
                *total_supply += 1;
            }
            PassportOperation::Transfer(args) => {
                if let Some(passport) = self
                    .state
                    .passports
                    .get_mut(&args.token_id)
                    .await
                    .expect("Failed to get passport")
                {
                    passport.owner = args.new_owner;
                }
            }
            PassportOperation::AddAchievement(args) => {
                if let Some(passport) = self
                    .state
                    .passports
                    .get_mut(&args.token_id)
                    .await
                    .expect("Failed to get passport")
                {
                    passport.achievements.push(args.achievement);
                }
            }
            PassportOperation::AddNetwork(args) => {
                if let Some(passport) = self
                    .state
                    .passports
                    .get_mut(&args.token_id)
                    .await
                    .expect("Failed to get passport")
                {
                    passport.networks.push(args.chain_id);
                }
            }
            PassportOperation::IncreaseScore(args) => {
                if let Some(passport) = self
                    .state
                    .passports
                    .get_mut(&args.token_id)
                    .await
                    .expect("Failed to get passport")
                {
                    passport.score += args.amount;
                }
            }
        }
    }

    async fn execute_message(&mut self, _message: Self::Message) {}

    async fn store(mut self) {
        self.state
            .save()
            .await
            .expect("Failed to save state");
    }
}
