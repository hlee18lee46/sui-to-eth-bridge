// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "solady/src/utils/ECDSA.sol";
import "./WrappedSui721.sol";

contract SuiBridge {
    using ECDSA for bytes32;

    address public relayer;               // MVP: single relayer key
    WrappedSui721 public wrapped;
    mapping(bytes32 => bool) public consumed;

    event Minted(bytes32 suiObjectId, uint256 tokenId, address to);

    constructor(address _relayer) {
        relayer = _relayer;
        wrapped = new WrappedSui721(address(this));
    }

    struct MintMsg {
        bytes32 suiObjectId;     // 32-byte object id from Sui
        uint16  srcChainId;      // Sui chain-id surrogate (choose constant, e.g., 7777)
        address to;              // recipient on Ethereum
        uint64  nonce;           // from LockedEvent
        string  tokenURI;        // immutable URI (ipfs / https)
    }

    function mintWrapped(MintMsg calldata m, bytes calldata sig) external {
        bytes32 digest = keccak256(
            abi.encodePacked(
                "SUI_LOCK",
                m.suiObjectId,
                m.srcChainId,
                uint256(block.chainid),
                m.to,
                m.nonce,
                keccak256(bytes(m.tokenURI))
            )
        ).toEthSignedMessageHash();

        require(!consumed[digest], "REPLAY");
        require(digest.recover(sig) == relayer, "BAD_SIG");
        consumed[digest] = true;

        uint256 tokenId = uint256(m.suiObjectId);
        wrapped.mint(m.to, tokenId, m.tokenURI);
        emit Minted(m.suiObjectId, tokenId, m.to);
    }

    function setRelayer(address newRelayer) external {
        require(msg.sender == relayer, "ONLY_RELAYER");
        relayer = newRelayer;
    }
}