// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ERC721} from "solmate/src/tokens/ERC721.sol";

contract WrappedSui721 is ERC721 {
    address public bridge;
    mapping(uint256 => string) private _uris;

    constructor(address _bridge) ERC721("Wrapped Sui NFT", "wSUI-NFT") {
        bridge = _bridge;
    }

    function tokenURI(uint256 id) public view override returns (string memory) {
        return _uris[id];
    }

    function mint(address to, uint256 id, string calldata uri) external {
        require(msg.sender == bridge, "ONLY_BRIDGE");
        _safeMint(to, id);
        _uris[id] = uri;
    }

    function burn(uint256 id) external {
        require(msg.sender == ownerOf(id), "NOT_OWNER");
        _burn(id);
        emit Burned(id, msg.sender);
    }

    event Burned(uint256 tokenId, address burner);
}